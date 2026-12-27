create table public.assistant_settings (
  id boolean primary key default true check (id),
  agreement_above bigint check (agreement_above > 0),
  exempt_categories text[] not null default '{}',
  updated_at timestamptz not null default now()
);

insert into public.assistant_settings (agreement_above, exempt_categories)
values (500000, array['Belanja', 'Belanja makan', 'Belanja bulanan', 'Bensin']);

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  price bigint not null check (price > 0),
  category text not null check (btrim(category) <> ''),
  status text not null
    check (status in ('waiting', 'asking', 'agreed', 'declined', 'bought')),
  ready_on date,
  reminder_id uuid references public.reminders (id) on delete set null,
  asked_by uuid not null default auth.uid() references public.profiles (id),
  answered_by uuid references public.profiles (id),
  entry_id uuid references public.money_entries (id) on delete set null,
  cover_from uuid references public.pockets (id) on delete set null,
  cover_to uuid references public.pockets (id) on delete set null,
  cover_amount bigint not null default 0 check (cover_amount >= 0),
  cover_month date,
  created_at timestamptz not null default now()
);

create index purchases_open_idx on public.purchases (created_at) where status <> 'bought';

alter table public.assistant_settings enable row level security;
alter table public.purchases enable row level security;

create policy household_only on public.assistant_settings
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_only on public.purchases
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.assistant_settings, public.purchases from anon;
grant select, insert, update, delete on public.assistant_settings, public.purchases
  to authenticated;

create function public.spending_months(p_today date)
returns table (month date, starts_on date, ends_on date, same_day date)
language sql
stable
set search_path = ''
as $$
  with current as (
    select
      s.month_start_day,
      public.budget_month_of(p_today, s.month_start_day) as month
    from public.budget_settings s
  ),
  first_record as (
    select min(transaction_date::date) as day from public.transactions
  )
  select
    m.month,
    public.budget_month_start(m.month, c.month_start_day),
    public.budget_month_start((m.month + interval '1 month')::date, c.month_start_day) - 1,
    public.budget_month_start(m.month, c.month_start_day)
      + (p_today - public.budget_month_start(c.month, c.month_start_day))
  from current c
  cross join generate_series(1, 3) back
  cross join lateral (
    select (c.month - make_interval(months => back))::date as month
  ) m
  cross join first_record f
  where f.day <= public.budget_month_start(m.month, c.month_start_day) + 6;
$$;

create function public.spending_habits(p_today date)
returns table (
  category_key text,
  category text,
  usual_month bigint,
  usual_so_far bigint,
  usual_rest bigint,
  usual_times bigint,
  spent_so_far bigint
)
language sql
stable
set search_path = ''
as $$
  with current as (
    select public.budget_month_start(
      public.budget_month_of(p_today, month_start_day), month_start_day
    ) as starts_on
    from public.budget_settings
  ),
  spending as (
    select
      lower(btrim(t.category)) as category_key,
      t.category,
      t.amount,
      t.transaction_date::date as day
    from public.transactions t
    where t.type = 'pengeluaran'
  ),
  keys as (
    select s.category_key, min(s.category) as category
    from spending s
    group by s.category_key
  ),
  per_month as (
    select
      k.category_key,
      m.month,
      coalesce(sum(s.amount), 0) as total,
      coalesce(sum(s.amount) filter (where s.day < m.same_day), 0) as so_far,
      coalesce(sum(s.amount) filter (where s.day >= m.same_day), 0) as rest,
      count(s.day) filter (where s.day >= m.same_day) as times
    from keys k
    cross join public.spending_months(p_today) m
    left join spending s
      on s.category_key = k.category_key and s.day between m.starts_on and m.ends_on
    group by k.category_key, m.month
  ),
  usual as (
    select
      p.category_key,
      percentile_cont(0.5) within group (order by p.total) as total,
      percentile_cont(0.5) within group (order by p.so_far) as so_far,
      percentile_cont(0.5) within group (order by p.rest) as rest,
      percentile_cont(0.5) within group (order by p.times) as times
    from per_month p
    group by p.category_key
  ),
  now_spent as (
    select
      s.category_key,
      sum(s.amount) as so_far,
      sum(s.amount) filter (where s.day = p_today) as today,
      count(*) filter (where s.day = p_today) as times_today
    from spending s
    cross join current c
    where s.day between c.starts_on and p_today
    group by s.category_key
  )
  select
    k.category_key,
    k.category,
    round(coalesce(u.total, 0))::bigint,
    round(coalesce(u.so_far, 0))::bigint,
    round(greatest(coalesce(u.rest, 0) - coalesce(n.today, 0), 0))::bigint,
    round(greatest(coalesce(u.times, 0) - coalesce(n.times_today, 0), 0))::bigint,
    round(coalesce(n.so_far, 0))::bigint
  from keys k
  left join usual u on u.category_key = k.category_key
  left join now_spent n on n.category_key = k.category_key;
$$;

create function public.monthly_spare(p_today date, p_plan jsonb)
returns bigint
language sql
stable
set search_path = ''
as $$
  with goal_categories as (
    select lower(btrim(c.category)) as category_key
    from jsonb_array_elements(p_plan -> 'pockets') p
    cross join lateral jsonb_array_elements_text(p -> 'categories') c (category)
    where p ->> 'kind' = 'goal'
  ),
  months as (
    select
      m.month,
      coalesce(sum(t.amount) filter (where t.type = 'pemasukan'), 0) as income,
      coalesce(sum(t.amount) filter (
        where t.type = 'pengeluaran'
          and lower(btrim(t.category)) not in (select category_key from goal_categories)
      ), 0) as spent
    from public.spending_months(p_today) m
    left join public.transactions t
      on t.transaction_date::date between m.starts_on and m.ends_on
    group by m.month
  )
  select greatest(
    coalesce(round(percentile_cont(0.5) within group (order by income - spent)), 0)
    - coalesce((
      select sum((p ->> 'allocated')::bigint)
      from jsonb_array_elements(p_plan -> 'pockets') p
      where p ->> 'kind' = 'goal'
    ), 0),
    0
  )::bigint
  from months;
$$;

create function public.pocket_rooms(p_plan jsonb, p_today date)
returns table (
  pocket_id uuid,
  name text,
  kind text,
  leftover text,
  allocated bigint,
  available bigint,
  target_amount bigint,
  category_key text,
  usual_rest bigint,
  usual_month bigint
)
language sql
stable
set search_path = ''
as $$
  select
    (p ->> 'id')::uuid,
    p ->> 'name',
    p ->> 'kind',
    p ->> 'leftover',
    (p ->> 'allocated')::bigint,
    (p ->> 'available')::bigint,
    (p ->> 'targetAmount')::bigint,
    lower(btrim(c.category)),
    coalesce(h.usual_rest, 0),
    coalesce(h.usual_month, 0)
  from jsonb_array_elements(p_plan -> 'pockets') p
  left join lateral jsonb_array_elements_text(p -> 'categories') c (category) on true
  left join public.spending_habits(p_today) h on h.category_key = lower(btrim(c.category));
$$;

create function public.purchase_sources(
  p_plan jsonb,
  p_today date,
  p_skip uuid,
  p_gap bigint,
  p_unassigned_room bigint
)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with rooms as (
    select
      r.pocket_id, r.name, r.kind, r.allocated, r.available, r.target_amount,
      r.available - case
        when r.kind = 'spending' then coalesce(sum(r.usual_rest), 0) else 0
      end as room
    from public.pocket_rooms(p_plan, p_today) r
    where r.kind <> 'bill' and r.pocket_id is distinct from p_skip
    group by r.pocket_id, r.name, r.kind, r.allocated, r.available, r.target_amount
  ),
  month as (
    select
      ((p_plan ->> 'month') || '-01')::date as month,
      (p_plan ->> 'monthStartDay')::integer as start_day
  ),
  goals as (
    select
      r.pocket_id,
      ceil((r.target_amount - r.available)::numeric / r.allocated)::integer as months,
      ceil((r.target_amount - r.available + p_gap)::numeric / r.allocated)::integer
        as months_after
    from rooms r
    where r.kind = 'goal' and r.allocated > 0 and r.target_amount > r.available
  ),
  sources as (
    select
      case r.kind when 'spending' then 1 else 2 end as position,
      r.available,
      jsonb_build_object(
        'pocketId', r.pocket_id,
        'name', r.name,
        'left', r.available - p_gap,
        'reachesOn', public.budget_month_start(
          (m.month + make_interval(months => g.months))::date, m.start_day
        ),
        'reachesOnAfter', public.budget_month_start(
          (m.month + make_interval(months => g.months_after))::date, m.start_day
        )
      ) as source
    from rooms r
    cross join month m
    left join goals g on g.pocket_id = r.pocket_id
    where r.room >= p_gap
    union all
    select 0, p_unassigned_room, jsonb_build_object(
      'pocketId', null,
      'name', null,
      'left', p_unassigned_room - p_gap,
      'reachesOn', null,
      'reachesOnAfter', null
    )
    where p_skip is not null and p_unassigned_room >= p_gap
  )
  select coalesce(jsonb_agg(source order by position, available), '[]'::jsonb)
  from sources;
$$;

create function public.purchase_advice(
  p_price bigint,
  p_category text,
  p_today date default current_date
)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_plan jsonb := public.money_plan(null, p_today);
  v_key text := lower(btrim(p_category));
  v_pocket jsonb;
  v_pocket_id uuid;
  v_kind text;
  v_first_record date;
  v_reason text;
  v_month date;
  v_start_day integer;
  v_over bigint;
  v_unassigned_room bigint;
  v_spare bigint;
  v_left bigint;
  v_held jsonb := '[]'::jsonb;
  v_held_total bigint := 0;
  v_others_month bigint := 0;
  v_room bigint;
  v_later bigint;
  v_months integer;
  v_save_months integer;
  v_verdict text;
  v_settings public.assistant_settings;
begin
  if p_price is null or p_price <= 0 then
    raise exception 'amount_missing';
  end if;
  if v_plan is null then
    return jsonb_build_object('verdict', 'unknown', 'reason', 'plan', 'price', p_price);
  end if;

  v_month := ((v_plan ->> 'month') || '-01')::date;
  v_start_day := (v_plan ->> 'monthStartDay')::integer;
  select * into v_settings from public.assistant_settings;

  select (
    select c.pocket_id
    from public.pocket_categories c
    where c.category_key = v_key and (c.person_id = auth.uid() or c.person_id is null)
    order by c.person_id nulls last
    limit 1
  ) into v_pocket_id;
  select p into v_pocket
  from jsonb_array_elements(v_plan -> 'pockets') p
  where p ->> 'id' = v_pocket_id::text;
  v_kind := v_pocket ->> 'kind';

  select coalesce(sum(greatest(-(p ->> 'available')::bigint, 0)), 0)::bigint into v_over
  from jsonb_array_elements(v_plan -> 'pockets') p;
  v_unassigned_room := (v_plan ->> 'unassigned')::bigint - v_over;
  v_spare := public.monthly_spare(p_today, v_plan);

  if v_pocket is null then
    v_left := (v_plan ->> 'unassigned')::bigint;
    v_room := v_unassigned_room;
  else
    v_left := (v_pocket ->> 'available')::bigint;
    if v_kind = 'spending' then
      select
        coalesce(jsonb_agg(
          jsonb_build_object('category', h.category, 'amount', h.usual_rest)
          order by h.usual_rest desc
        ) filter (where h.usual_rest > 0), '[]'::jsonb),
        coalesce(sum(h.usual_rest), 0),
        coalesce(sum(h.usual_month), 0)
      into v_held, v_held_total, v_others_month
      from jsonb_array_elements_text(v_pocket -> 'categories') c (category)
      join public.spending_habits(p_today) h on h.category_key = lower(btrim(c.category))
      where h.category_key <> v_key;
    end if;
    v_room := v_left - v_held_total;
  end if;

  select min(transaction_date::date) into v_first_record from public.transactions;
  v_reason := case
    when not exists (select 1 from public.spending_months(p_today)) then 'records'
    when not (v_plan ->> 'isAllocated')::boolean then 'allocation'
    when (
      select count(*) from public.money_entries where status = 'needs_review'
    ) >= 5 then 'review'
  end;

  if v_reason is not null then
    v_verdict := 'unknown';
  elsif p_price <= v_room then
    v_verdict := 'yes';
  else
    for step in 1..3 loop
      v_later := case
        when v_pocket is null then v_room + v_spare * step
        when v_kind = 'goal' or v_pocket ->> 'leftover' = 'carry' then
          v_room + ((v_pocket ->> 'allocated')::bigint - v_others_month) * step
        else coalesce((
          select a.amount
          from public.pocket_allocations a
          where a.pocket_id = v_pocket_id
            and a.month = (v_month + make_interval(months => step))::date
        ), (v_pocket ->> 'allocated')::bigint) - v_others_month
      end;
      if p_price <= v_later then
        v_months := step;
        exit;
      end if;
    end loop;
    v_verdict := case when v_months is null then 'no' else 'wait' end;
  end if;

  if v_verdict = 'no' and v_spare > 0 then
    v_save_months := ceil(
      (p_price - greatest(v_unassigned_room, 0))::numeric / v_spare
    )::integer;
    v_save_months := case when v_save_months between 1 and 60 then v_save_months end;
  end if;

  return jsonb_build_object(
    'verdict', v_verdict,
    'reason', v_reason,
    'price', p_price,
    'pocketId', v_pocket_id,
    'pocketName', v_pocket ->> 'name',
    'pocketKind', v_kind,
    'unassigned', (v_plan ->> 'unassigned')::bigint,
    'over', v_over,
    'left', v_left,
    'held', v_held,
    'room', v_room,
    'endsOn', v_plan ->> 'endsOn',
    'recordDays', p_today - v_first_record,
    'readyOn', case when v_months is not null then public.budget_month_start(
      (v_month + make_interval(months => v_months))::date, v_start_day
    ) end,
    'leftAfterReady', case when v_months is not null then v_later - p_price end,
    'monthlySpare', v_spare,
    'savedOn', case when v_save_months is not null then public.budget_month_start(
      (v_month + make_interval(months => v_save_months))::date, v_start_day
    ) end,
    'needsAgreement', coalesce(
      p_price > v_settings.agreement_above
      and v_kind is distinct from 'bill'
      and not exists (
        select 1 from unnest(v_settings.exempt_categories) e
        where lower(btrim(e)) = v_key
      ),
      false
    ),
    'sources', case
      when v_verdict in ('wait', 'no') then public.purchase_sources(
        v_plan, p_today, v_pocket_id, p_price - greatest(v_room, 0), v_unassigned_room
      )
      else '[]'::jsonb
    end
  );
end;
$$;

create function public.wait_for_purchase(
  p_name text,
  p_price bigint,
  p_category text,
  p_ready_on date,
  p_reminder_title text
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_reminder_id uuid;
  v_id uuid;
begin
  insert into public.reminders (title, start_at, created_by)
  values (
    btrim(p_reminder_title),
    (p_ready_on + time '08:00') at time zone 'Asia/Jakarta',
    auth.uid()
  )
  returning id into v_reminder_id;

  insert into public.purchases (name, price, category, status, ready_on, reminder_id)
  values (btrim(p_name), p_price, btrim(p_category), 'waiting', p_ready_on, v_reminder_id)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.drop_purchase(p_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_reminder_id uuid;
begin
  delete from public.purchases
  where id = p_id and status <> 'bought'
  returning reminder_id into v_reminder_id;
  delete from public.reminders where id = v_reminder_id;
end;
$$;

create function public.answer_purchase(p_id uuid, p_agreed boolean)
returns void
language plpgsql
set search_path = ''
as $$
begin
  update public.purchases
  set status = case when p_agreed then 'agreed' else 'declined' end,
      answered_by = auth.uid()
  where id = p_id and status = 'asking' and asked_by <> auth.uid();
  if not found then
    raise exception 'purchase_not_open';
  end if;
end;
$$;

create function public.record_purchase(p_purchase jsonb, p_today date default current_date)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := (p_purchase ->> 'id')::uuid;
  v_name text := btrim(p_purchase ->> 'name');
  v_price bigint := (p_purchase ->> 'price')::bigint;
  v_category text := btrim(p_purchase ->> 'category');
  v_cover text := coalesce(p_purchase ->> 'cover', 'none');
  v_saved public.purchases;
  v_advice jsonb;
  v_entry jsonb;
  v_room bigint;
  v_gap bigint := 0;
  v_pocket_id uuid;
  v_from uuid;
  v_month date;
begin
  perform pg_advisory_xact_lock(hashtext('dw_purchases'));
  select * into v_saved from public.purchases where id = v_id;
  if v_saved.status = 'bought' then
    return jsonb_build_object('id', v_id, 'status', 'recorded');
  end if;

  v_advice := public.purchase_advice(v_price, v_category, p_today);
  if (v_advice ->> 'needsAgreement')::boolean
    and (
      v_saved.status is distinct from 'agreed'
      or v_saved.price < v_price
      or lower(btrim(v_saved.category)) <> lower(v_category)
    )
  then
    raise exception 'agreement_missing';
  end if;

  v_entry := public.record_money_entry(jsonb_build_object(
    'source', 'manual',
    'source_key', v_id,
    'direction', 'out',
    'amount', v_price,
    'note', v_name,
    'category', v_category,
    'account_id', p_purchase ->> 'account_id',
    'occurred_at', coalesce(p_purchase ->> 'occurred_at', now()::text)
  ));

  if v_cover <> 'none' and v_entry ->> 'status' in ('recorded', 'merged') then
    v_room := (v_advice ->> 'room')::bigint
      + case when v_entry ->> 'status' = 'merged' then v_price else 0 end;
    v_gap := v_price - greatest(v_room, 0);
    v_pocket_id := (v_advice ->> 'pocketId')::uuid;
    v_from := case when v_cover <> 'unassigned' then v_cover::uuid end;
    if v_gap > 0 and v_from is distinct from v_pocket_id then
      v_month := ((public.money_plan(null, p_today) ->> 'month') || '-01')::date;
      perform public.move_between_pockets(v_month, v_from, v_pocket_id, v_gap);
    else
      v_gap := 0;
    end if;
  end if;

  if v_saved.reminder_id is not null then
    delete from public.reminders where id = v_saved.reminder_id;
  end if;

  insert into public.purchases (
    id, name, price, category, status, entry_id,
    cover_from, cover_to, cover_amount, cover_month
  )
  values (
    v_id, v_name, v_price, v_category, 'bought', (v_entry ->> 'entry_id')::uuid,
    v_from, v_pocket_id, v_gap, v_month
  )
  on conflict (id) do update set
    name = excluded.name,
    price = excluded.price,
    category = excluded.category,
    status = 'bought',
    entry_id = excluded.entry_id,
    cover_from = excluded.cover_from,
    cover_to = excluded.cover_to,
    cover_amount = excluded.cover_amount,
    cover_month = excluded.cover_month;

  return jsonb_build_object('id', v_id, 'status', v_entry ->> 'status');
end;
$$;

create function public.undo_purchase(p_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_saved public.purchases;
begin
  perform pg_advisory_xact_lock(hashtext('dw_purchases'));
  select * into v_saved from public.purchases where id = p_id and status = 'bought';
  if not found then
    return;
  end if;
  perform public.undo_money_entry(v_saved.entry_id);
  if v_saved.cover_amount > 0 then
    insert into public.pocket_allocations (pocket_id, month, amount)
    select id, v_saved.cover_month, change
    from (values
      (v_saved.cover_from, v_saved.cover_amount),
      (v_saved.cover_to, -v_saved.cover_amount)
    ) as moves (id, change)
    where id is not null
    on conflict (pocket_id, month) do update
    set amount = public.pocket_allocations.amount + excluded.amount, updated_at = now();
  end if;
  delete from public.purchases where id = p_id;
end;
$$;

create function public.money_todo(p_today date default current_date)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with plan as materialized (
    select public.money_plan(null, p_today) as doc
  ),
  pockets as (
    select
      p as pocket,
      (p ->> 'available')::bigint as available,
      (doc ->> 'isAllocated')::boolean as is_allocated
    from plan
    cross join lateral jsonb_array_elements(doc -> 'pockets') p
  ),
  bills as (
    select
      case when (pocket ->> 'dueOn')::date <= p_today + 1 then 1 else 5 end as position,
      pocket ->> 'dueOn' as tie,
      jsonb_build_object(
        'type', 'bill',
        'pocketId', pocket ->> 'id',
        'name', pocket ->> 'name',
        'category', pocket -> 'categories' ->> 0,
        'amount', case when available > 0 then available
          else (pocket ->> 'allocated')::bigint end,
        'dueOn', pocket ->> 'dueOn',
        'hasMoney', available > 0
      ) as item
    from pockets
    where pocket ->> 'kind' = 'bill'
      and (pocket ->> 'spent')::bigint = 0
      and (pocket ->> 'dueOn')::date between p_today - 7 and p_today + 3
  ),
  requests as (
    select
      case when u.status = 'asking' then 2 else 4 end,
      u.created_at::text,
      jsonb_build_object(
        'type', u.status, 'purchaseId', u.id, 'name', u.name,
        'amount', u.price, 'category', u.category
      )
    from public.purchases u
    where (u.status = 'asking' and u.asked_by <> auth.uid())
      or (u.status = 'agreed' and u.asked_by = auth.uid())
  ),
  divide as (
    select 3, '', jsonb_build_object(
      'type', 'divide', 'amount', (doc ->> 'unassigned')::bigint
    )
    from plan
    where not (doc ->> 'isAllocated')::boolean
      and (doc ->> 'unassigned')::bigint > 0
      and jsonb_array_length(doc -> 'pockets') > 0
  ),
  overspent as (
    select 6, pocket ->> 'name', jsonb_build_object(
      'type', 'over',
      'pocketId', pocket ->> 'id',
      'name', pocket ->> 'name',
      'amount', -available
    )
    from pockets
    where pocket ->> 'kind' = 'spending' and available < 0 and is_allocated
  ),
  habits as (
    select
      k.pocket,
      k.available,
      h.*,
      sum(h.usual_rest) over (partition by k.pocket ->> 'id') - k.available as missing,
      row_number() over (
        partition by k.pocket ->> 'id'
        order by h.spent_so_far - h.usual_so_far desc, h.usual_rest desc
      ) as place
    from pockets k
    cross join lateral jsonb_array_elements_text(k.pocket -> 'categories') c (category)
    join public.spending_habits(p_today) h on h.category_key = lower(btrim(c.category))
    where k.pocket ->> 'kind' = 'spending'
      and k.is_allocated
      and k.available >= 0
      and h.usual_rest > 0
  ),
  holds as (
    select 7, pocket ->> 'name', jsonb_build_object(
      'type', 'hold',
      'pocketId', pocket ->> 'id',
      'name', pocket ->> 'name',
      'amount', missing,
      'endsOn', (select doc ->> 'endsOn' from plan),
      'perDay', floor(available::numeric / (
        (select (doc ->> 'endsOn')::date from plan) - p_today + 1
      ))::bigint,
      'category', category,
      'usualTimes', usual_times,
      'allowedTimes', case when usual_times > 0 then
        floor(greatest(usual_rest - missing, 0) * usual_times / usual_rest)::bigint
      end
    )
    from habits
    where place = 1 and missing * 20 >= (pocket ->> 'allocated')::bigint and missing > 0
  ),
  ready as (
    select 8, u.ready_on::text, jsonb_build_object(
      'type', 'ready', 'purchaseId', u.id, 'name', u.name,
      'amount', u.price, 'category', u.category
    )
    from public.purchases u
    where u.status = 'waiting' and u.ready_on <= p_today
  ),
  review as (
    select 9, '', jsonb_build_object('type', 'review', 'count', count(*))
    from public.money_entries
    where status = 'needs_review'
    having count(*) > 0
  ),
  items as (
    select position, tie, item from bills
    union all select * from requests
    union all select * from divide
    union all select * from overspent
    union all select * from holds
    union all select * from ready
    union all select * from review
  )
  select coalesce(jsonb_agg(item order by position, tie), '[]'::jsonb) from items;
$$;

revoke execute on function
  public.spending_months(date),
  public.spending_habits(date),
  public.monthly_spare(date, jsonb),
  public.pocket_rooms(jsonb, date),
  public.purchase_sources(jsonb, date, uuid, bigint, bigint),
  public.purchase_advice(bigint, text, date),
  public.wait_for_purchase(text, bigint, text, date, text),
  public.drop_purchase(uuid),
  public.answer_purchase(uuid, boolean),
  public.record_purchase(jsonb, date),
  public.undo_purchase(uuid),
  public.money_todo(date)
from public, anon;

grant execute on function
  public.spending_months(date),
  public.spending_habits(date),
  public.monthly_spare(date, jsonb),
  public.pocket_rooms(jsonb, date),
  public.purchase_sources(jsonb, date, uuid, bigint, bigint),
  public.purchase_advice(bigint, text, date),
  public.wait_for_purchase(text, bigint, text, date, text),
  public.drop_purchase(uuid),
  public.answer_purchase(uuid, boolean),
  public.record_purchase(jsonb, date),
  public.undo_purchase(uuid),
  public.money_todo(date)
to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table
      public.assistant_settings,
      public.purchases;
  end if;
end;
$$;
