alter table public.automation_settings add column fills_plan boolean not null default true;

create table public.plan_fills (
  month date primary key check (extract(day from month) = 1),
  filled_at timestamptz not null default now(),
  started_plan boolean not null,
  new_pockets uuid[] not null default '{}',
  touched_at timestamptz,
  undone_at timestamptz
);

alter table public.plan_fills enable row level security;

create policy household_only on public.plan_fills
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.plan_fills from anon, authenticated;
grant select on public.plan_fills to authenticated;

create function public.note_own_division()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and coalesce(current_setting('dw.filling', true), '') <> 'on' then
    update public.plan_fills
    set touched_at = now()
    where month = coalesce(new.month, old.month) and touched_at is null;
  end if;
  return null;
end;
$$;

create trigger note_own_division
  after insert or update or delete on public.pocket_allocations
  for each row execute function public.note_own_division();

create function public.usual_start_day()
returns integer
language sql
stable
set search_path = ''
as $$
  with largest as (
    select distinct on (date_trunc('month', t.transaction_date::date))
      extract(day from t.transaction_date::date)::integer as day
    from public.transactions t
    where t.type = 'pemasukan'
    order by date_trunc('month', t.transaction_date::date), t.amount desc, t.transaction_date
  )
  select case
    when count(*) >= 2 and max(day) - min(day) <= 3 then least(min(day), 28)
    else 1
  end
  from largest;
$$;

create function public.complete_periods(p_today date, p_start_day integer)
returns table (back integer, starts_on date, ends_on date)
language sql
stable
set search_path = ''
as $$
  with periods as (
    select
      b as back,
      public.budget_month_start((m.month - make_interval(months => b))::date, p_start_day)
        as starts_on,
      public.budget_month_start((m.month - make_interval(months => b - 1))::date, p_start_day) - 1
        as ends_on
    from (select public.budget_month_of(p_today, p_start_day) as month) m
    cross join generate_series(1, 3) b
  )
  select p.back, p.starts_on, p.ends_on
  from periods p
  where (select min(t.transaction_date::date) from public.transactions t) <= p.starts_on + 6;
$$;

create function public.usual_spending(p_today date, p_start_day integer)
returns table (category text, amount bigint, spent_now bigint, due_day integer)
language sql
stable
set search_path = ''
as $$
  with spending as (
    select
      lower(btrim(t.category)) as key,
      btrim(t.category) as category,
      t.amount,
      t.transaction_date::date as day,
      t.created_at
    from public.transactions t
    where t.type = 'pengeluaran'
      and btrim(t.category) <> ''
      and t.category <> 'Belum dipilih'
  ),
  categories as (
    select s.key, (array_agg(s.category order by s.day desc, s.created_at desc))[1] as category
    from spending s
    group by s.key
  ),
  per_period as (
    select
      c.key,
      p.back,
      coalesce(sum(s.amount), 0) as total,
      count(s.key) as times,
      min(extract(day from s.day))::integer as day
    from categories c
    cross join public.complete_periods(p_today, p_start_day) p
    left join spending s on s.key = c.key and s.day between p.starts_on and p.ends_on
    group by c.key, p.back
  ),
  usual as (
    select
      p.key,
      percentile_cont(0.5) within group (order by p.total)::numeric as amount,
      round(percentile_cont(0.5) within group (order by p.day)::numeric)::integer as day,
      count(*) >= 2 and min(p.times) = 1 and max(p.times) = 1
        and max(p.day) - min(p.day) <= 5 as is_once
    from per_period p
    group by p.key
  ),
  now_spent as (
    select s.key, sum(s.amount) as amount
    from spending s
    where s.day >= public.budget_month_start(
        public.budget_month_of(p_today, p_start_day), p_start_day
      )
      and s.day < public.budget_month_start(
        (public.budget_month_of(p_today, p_start_day) + interval '1 month')::date, p_start_day
      )
    group by s.key
  )
  select
    c.category,
    coalesce(round(u.amount), 0)::bigint,
    coalesce(n.amount, 0)::bigint,
    case
      when u.is_once
        and lower(c.category) <> 'lainnya'
        and not exists (
          select 1 from per_period p
          where p.key = c.key and abs(p.total - u.amount) > u.amount * 0.25
        )
      then u.day
    end
  from categories c
  left join usual u on u.key = c.key
  left join now_spent n on n.key = c.key;
$$;

create function public.new_plan_pockets(p_today date, p_start_day integer, p_taken text[])
returns table (
  place integer,
  name text,
  kind text,
  categories text[],
  due_day integer,
  amount bigint,
  usual bigint,
  spent_now bigint
)
language sql
stable
set search_path = ''
as $$
  with untaken as (
    select
      u.*,
      case when u.due_day is null then 10000 else 1000 end as step
    from public.usual_spending(p_today, p_start_day) u
    where lower(u.category) <> all (p_taken)
      and greatest(u.amount, u.spent_now) > 0
      and exists (select 1 from public.complete_periods(p_today, p_start_day))
  ),
  sized as (
    select
      u.category,
      u.due_day,
      ceil(greatest(u.amount, u.spent_now)::numeric / u.step)::bigint * u.step as amount,
      u.amount as usual,
      u.spent_now
    from untaken u
  ),
  ranked as (
    select
      s.*,
      count(*) filter (where s.due_day is null) over () as spending_count,
      row_number() over (
        partition by s.due_day is null
        order by lower(s.category) = 'lainnya', s.amount desc, s.category
      ) as rank
    from sized s
  ),
  placed as (
    select
      r.*,
      r.due_day is null and r.spending_count > 8
        and (r.rank > 7 or lower(r.category) = 'lainnya') as is_joined
    from ranked r
  )
  select 1, p.category, 'bill', array[p.category], p.due_day, p.amount, p.usual, p.spent_now
  from placed p
  where p.due_day is not null
  union all
  select 2, p.category, 'spending', array[p.category], null, p.amount, p.usual, p.spent_now
  from placed p
  where p.due_day is null and not p.is_joined
  union all
  select 3, 'Lainnya', 'spending', array_agg(p.category order by p.amount desc), null,
    sum(p.amount)::bigint, sum(p.usual)::bigint, sum(p.spent_now)::bigint
  from placed p
  where p.is_joined
  having count(*) > 0;
$$;

create function public.money_to_divide()
returns jsonb
language sql
stable
set search_path = ''
as $$
  with spendable as (
    select a.id, a.name, a.initial_balance, a.is_balance_known
    from public.accounts a
    where a.type not in ('tabungan', 'saham')
  )
  select jsonb_build_object(
    'withoutBalance', coalesce(
      jsonb_agg(s.name order by s.name) filter (where not s.is_balance_known), '[]'::jsonb
    ),
    'amount', case when count(*) > 0 and bool_and(s.is_balance_known) then
      sum(s.initial_balance)
      + coalesce((
        select sum(case t.type when 'pemasukan' then t.amount else -t.amount end)
        from public.transactions t
        where t.account_id in (select id from spendable)
      ), 0)
      + coalesce((
        select sum(
          case when r.to_account_id in (select id from spendable) then r.amount else 0 end
          - case when r.from_account_id in (select id from spendable) then r.amount else 0 end
        )
        from public.account_transfers r
      ), 0)
    end
  )
  from spendable s;
$$;

create function public.draft_money_plan(p_today date default current_date)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_plan jsonb := public.money_plan(null, p_today);
  v_start_day integer;
  v_month date;
  v_money jsonb;
  v_money_now bigint;
  v_first date;
  v_months integer;
  v_existing jsonb;
  v_taken text[];
  v_pockets jsonb;
  v_left bigint;
  v_base jsonb;
begin
  if v_plan is not null and (
    (v_plan ->> 'isAllocated')::boolean
    or p_today not between (v_plan ->> 'startsOn')::date and (v_plan ->> 'endsOn')::date
  ) then
    return jsonb_build_object('status', 'divided', 'month', v_plan ->> 'month');
  end if;

  v_start_day := coalesce((v_plan ->> 'monthStartDay')::integer, public.usual_start_day());
  v_month := public.budget_month_of(p_today, v_start_day);
  v_base := jsonb_build_object('month', to_char(v_month, 'YYYY-MM'), 'startDay', v_start_day);
  select min(t.transaction_date::date) into v_first from public.transactions t;
  select count(*) into v_months from public.complete_periods(p_today, v_start_day);
  v_existing := coalesce(v_plan -> 'pockets', '[]'::jsonb);

  if v_months = 0 and v_existing = '[]'::jsonb then
    return v_base || jsonb_build_object(
      'status', 'waiting',
      'readyOn', (
        select public.budget_month_start(
          (f.month + case when v_first - f.starts_on <= 6
            then interval '1 month' else interval '2 months' end)::date,
          v_start_day
        )
        from (
          select m.month, public.budget_month_start(m.month, v_start_day) as starts_on
          from (select public.budget_month_of(v_first, v_start_day) as month) m
        ) f
        where v_first is not null
      )
    );
  end if;

  if v_plan is null then
    v_money := public.money_to_divide();
    v_money_now := (v_money ->> 'amount')::numeric::bigint;
    if coalesce(v_money_now, 0) <= 0 then
      return v_base || jsonb_build_object(
        'status', 'needs_balance', 'withoutBalance', v_money -> 'withoutBalance'
      );
    end if;
  end if;

  select coalesce(array_agg(lower(btrim(c))), '{}')
  into v_taken
  from jsonb_array_elements(v_existing) p
  cross join lateral jsonb_array_elements_text(p -> 'categories') c;

  with known as (
    select
      p.place,
      p.pocket,
      p.pocket ->> 'kind' as kind,
      coalesce((
        select sum(u.amount)
        from public.usual_spending(p_today, v_start_day) u
        where lower(u.category) in (
          select lower(btrim(c)) from jsonb_array_elements_text(p.pocket -> 'categories') c
        )
      ), 0) as usual
    from jsonb_array_elements(v_existing) with ordinality p (pocket, place)
  ),
  every as (
    select
      0 as place, k.place as rank, k.pocket ->> 'id' as id, k.pocket ->> 'name' as name, k.kind,
      k.pocket -> 'categories' as categories, (k.pocket ->> 'dueDay')::integer as due_day,
      greatest(
        coalesce(
          nullif((k.pocket ->> 'previousAllocated')::bigint, 0),
          ceil(k.usual / case k.kind when 'bill' then 1000 else 10000 end)::bigint
            * case k.kind when 'bill' then 1000 else 10000 end
        ),
        (k.pocket ->> 'spent')::bigint
      ) as amount,
      case when k.kind = 'goal' then 0 else k.usual end as usual,
      0::bigint as spent_now
    from known k
    union all
    select
      n.place,
      row_number() over (partition by n.place order by n.due_day, n.amount desc, n.name),
      null, n.name, n.kind, to_jsonb(n.categories), n.due_day, n.amount, n.usual, n.spent_now
    from public.new_plan_pockets(p_today, v_start_day, v_taken) n
  )
  select
    jsonb_agg(
      jsonb_build_object(
        'pocketId', e.id, 'name', e.name, 'kind', e.kind, 'categories', e.categories,
        'dueDay', e.due_day, 'amount', e.amount, 'usual', e.usual
      )
      order by e.place, e.rank
    ) filter (where e.amount > 0),
    coalesce((v_plan ->> 'unassigned')::bigint, v_money_now)
      + sum(e.spent_now) - sum(e.amount) filter (where e.amount > 0)
  into v_pockets, v_left
  from every e;

  if v_pockets is null then
    return v_base || jsonb_build_object('status', 'waiting', 'readyOn', null);
  end if;
  return v_base || jsonb_build_object(
    'status', case when v_left < 0 then 'short' else 'ready' end,
    'moneyNow', v_money_now,
    'months', v_months,
    'left', v_left,
    'pockets', v_pockets
  );
end;
$$;

create function public.apply_money_draft(p_draft jsonb, p_today date, p_person uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_month date := ((p_draft ->> 'month') || '-01')::date;
  v_starts boolean := not exists (select 1 from public.budget_settings);
  v_pocket jsonb;
  v_id uuid;
  v_new uuid[] := '{}';
begin
  if v_starts then
    perform public.save_budget_settings(
      (p_draft ->> 'startDay')::integer, (p_draft ->> 'moneyNow')::bigint, p_today
    );
  end if;
  for v_pocket in select * from jsonb_array_elements(p_draft -> 'pockets') loop
    v_id := coalesce((v_pocket ->> 'pocketId')::uuid, (
      select p.id
      from public.pockets p
      where lower(btrim(p.name)) = lower(btrim(v_pocket ->> 'name'))
    ));
    if v_id is null then
      insert into public.pockets (name, kind, due_day, created_by)
      values (
        left(v_pocket ->> 'name', 40), v_pocket ->> 'kind', (v_pocket ->> 'dueDay')::integer,
        p_person
      )
      returning id into v_id;
      v_new := v_new || v_id;
    end if;
    if v_pocket ->> 'pocketId' is null then
      insert into public.pocket_categories (pocket_id, category)
      select v_id, c from jsonb_array_elements_text(v_pocket -> 'categories') c
      on conflict do nothing;
    end if;
    insert into public.pocket_allocations (pocket_id, month, amount)
    values (v_id, v_month, (v_pocket ->> 'amount')::bigint)
    on conflict (pocket_id, month) do update
    set amount = public.pocket_allocations.amount + excluded.amount, updated_at = now();
  end loop;
  return jsonb_build_object('month', v_month, 'startedPlan', v_starts, 'newPockets', v_new);
end;
$$;

create function public.has_many_questions()
returns boolean
language sql
stable
set search_path = ''
as $$
  select count(*) >= 5 from public.money_entries where status = 'needs_review';
$$;

create function public.fill_money_plan(p_now timestamptz default now())
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (p_now at time zone 'Asia/Jakarta')::date;
  v_draft jsonb;
  v_applied jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('dw_money_plan'));
  if not coalesce((select fills_plan from public.automation_settings), true) then
    return false;
  end if;
  v_draft := public.draft_money_plan(v_today);
  if v_draft ->> 'status' <> 'ready' or public.has_many_questions() or exists (
    select 1 from public.plan_fills where month = ((v_draft ->> 'month') || '-01')::date
  ) then
    return false;
  end if;
  perform set_config('dw.filling', 'on', true);
  v_applied := public.apply_money_draft(v_draft, v_today, (
    select p.id from public.profiles p order by p.created_at, p.id limit 1
  ));
  perform set_config('dw.filling', '', true);
  insert into public.plan_fills (month, filled_at, started_plan, new_pockets)
  values (
    (v_applied ->> 'month')::date, p_now, (v_applied ->> 'startedPlan')::boolean,
    array(select n::uuid from jsonb_array_elements_text(v_applied -> 'newPockets') n)
  );
  return true;
end;
$$;

create function public.use_money_draft(p_today date default current_date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_draft jsonb;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed';
  end if;
  perform pg_advisory_xact_lock(hashtext('dw_money_plan'));
  v_draft := public.draft_money_plan(p_today);
  if v_draft ->> 'status' not in ('ready', 'short') then
    raise exception 'draft_gone';
  end if;
  perform public.apply_money_draft(v_draft, p_today, auth.uid());
end;
$$;

create function public.undo_money_plan()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_fill public.plan_fills;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed';
  end if;
  perform pg_advisory_xact_lock(hashtext('dw_money_plan'));
  select * into v_fill
  from public.plan_fills
  where undone_at is null and touched_at is null
  order by month desc
  limit 1;
  if not found then
    raise exception 'plan_changed';
  end if;
  perform set_config('dw.filling', 'on', true);
  delete from public.pocket_allocations where month = v_fill.month;
  delete from public.pockets p
  where p.id = any (v_fill.new_pockets)
    and not exists (select 1 from public.pocket_allocations a where a.pocket_id = p.id);
  if v_fill.started_plan and not exists (select 1 from public.pockets) then
    delete from public.budget_settings;
  end if;
  perform set_config('dw.filling', '', true);
  update public.plan_fills set undone_at = now() where month = v_fill.month;
end;
$$;

create function public.set_plan_filling(p_is_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_household_member() then
    raise exception 'not_allowed';
  end if;
  insert into public.automation_settings (fills_plan)
  values (p_is_on)
  on conflict (id) do update
  set fills_plan = excluded.fills_plan, updated_at = now();
  if p_is_on then
    delete from public.plan_fills where undone_at is not null;
    perform public.fill_money_plan(clock_timestamp());
  end if;
end;
$$;

create function public.plan_automation(p_now timestamptz default now())
returns jsonb
language sql
stable
set search_path = ''
as $$
  select d.draft || jsonb_build_object(
    'isOn', coalesce((select s.fills_plan from public.automation_settings s), true),
    'hasManyQuestions', public.has_many_questions(),
    'filledAt', (
      select f.filled_at
      from public.plan_fills f
      where to_char(f.month, 'YYYY-MM') = d.draft ->> 'month'
        and d.draft ->> 'status' = 'divided'
        and f.touched_at is null
        and f.undone_at is null
    ),
    'isUndone', exists (
      select 1 from public.plan_fills f
      where to_char(f.month, 'YYYY-MM') = d.draft ->> 'month' and f.undone_at is not null
    )
  )
  from (
    select public.draft_money_plan((p_now at time zone 'Asia/Jakarta')::date) as draft
  ) d;
$$;

create function public.remember_still_at_home()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.staple_signs (thing, sign, noted_on)
  values (
    public.thing_key(old.title), 'still', (clock_timestamp() at time zone 'Asia/Jakarta')::date
  )
  on conflict do nothing;
  return null;
end;
$$;

create trigger remember_still_at_home
  after delete on public.shopping_items
  for each row when (old.filled_by_dw_at is not null and not old.is_done)
  execute function public.remember_still_at_home();

create or replace function public.fill_in(p_now timestamptz default now())
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job text;
begin
  foreach v_job in array array['fill_menu', 'fill_shopping', 'fill_money_plan'] loop
    begin
      execute format('select public.%I($1)', v_job) using p_now;
    exception when others then
      raise warning '% skipped: %', v_job, sqlerrm;
    end;
  end loop;
end;
$$;

create or replace function public.automation_report(p_now timestamptz default now())
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'menu', public.menu_automation(p_now),
    'staples', public.staples_overview(p_now),
    'order', public.order_ideas(p_now),
    'plan', public.plan_automation(p_now)
  );
$$;

revoke execute on function
  public.note_own_division(),
  public.remember_still_at_home(),
  public.apply_money_draft(jsonb, date, uuid),
  public.fill_money_plan(timestamptz)
from public, anon, authenticated;

revoke execute on function
  public.usual_start_day(),
  public.complete_periods(date, integer),
  public.usual_spending(date, integer),
  public.new_plan_pockets(date, integer, text[]),
  public.money_to_divide(),
  public.has_many_questions(),
  public.draft_money_plan(date),
  public.use_money_draft(date),
  public.undo_money_plan(),
  public.set_plan_filling(boolean),
  public.plan_automation(timestamptz)
from public, anon;

grant execute on function
  public.usual_start_day(),
  public.complete_periods(date, integer),
  public.usual_spending(date, integer),
  public.new_plan_pockets(date, integer, text[]),
  public.money_to_divide(),
  public.has_many_questions(),
  public.draft_money_plan(date),
  public.use_money_draft(date),
  public.undo_money_plan(),
  public.set_plan_filling(boolean),
  public.plan_automation(timestamptz)
to authenticated;
