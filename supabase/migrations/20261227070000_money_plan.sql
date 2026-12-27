create function public.is_household_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid());
$$;

create table public.budget_settings (
  id boolean primary key default true check (id),
  month_start_day smallint not null default 1 check (month_start_day between 1 and 28),
  first_month date not null check (extract(day from first_month) = 1),
  opening_amount bigint not null default 0,
  updated_at timestamptz not null default now()
);

create table public.pockets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  kind text not null check (kind in ('spending', 'bill', 'goal')),
  owner_id uuid references public.profiles (id),
  leftover text not null default 'return' check (leftover in ('return', 'carry')),
  due_day smallint check (due_day between 1 and 31),
  target_amount bigint check (target_amount > 0),
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint pockets_goal_carries check (kind <> 'goal' or leftover = 'carry'),
  constraint pockets_due_day_for_bills check (due_day is null or kind = 'bill'),
  constraint pockets_target_for_goals check (target_amount is null or kind = 'goal')
);

create unique index pockets_name_key on public.pockets (lower(btrim(name)));

create table public.pocket_categories (
  id uuid primary key default gen_random_uuid(),
  pocket_id uuid not null references public.pockets (id) on delete cascade,
  category text not null check (btrim(category) <> ''),
  category_key text not null generated always as (lower(btrim(category))) stored,
  person_id uuid references public.profiles (id),
  unique nulls not distinct (category_key, person_id)
);

create index pocket_categories_pocket_id_idx on public.pocket_categories (pocket_id);

create table public.pocket_allocations (
  pocket_id uuid not null references public.pockets (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  amount bigint not null,
  updated_at timestamptz not null default now(),
  primary key (pocket_id, month)
);

alter table public.budget_settings enable row level security;
alter table public.pockets enable row level security;
alter table public.pocket_categories enable row level security;
alter table public.pocket_allocations enable row level security;

create policy household_only on public.budget_settings
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_only on public.pockets
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_only on public.pocket_categories
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_only on public.pocket_allocations
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.budget_settings, public.pockets,
  public.pocket_categories, public.pocket_allocations from anon;
grant select, insert, update, delete on public.budget_settings, public.pockets,
  public.pocket_categories, public.pocket_allocations to authenticated;

create function public.budget_month_start(p_month date, p_start_day integer)
returns date
language sql
immutable
set search_path = ''
as $$
  select case
    when p_start_day < 15 then p_month + (p_start_day - 1)
    else (p_month - interval '1 month')::date + (p_start_day - 1)
  end;
$$;

create function public.budget_month_of(p_date date, p_start_day integer)
returns date
language sql
immutable
set search_path = ''
as $$
  select (
    date_trunc('month', p_date::timestamp)
    + case
        when p_start_day < 15 and extract(day from p_date) < p_start_day
          then interval '-1 month'
        when p_start_day >= 15 and extract(day from p_date) >= p_start_day
          then interval '1 month'
        else interval '0'
      end
  )::date;
$$;

create function public.money_plan(p_month date default null, p_today date default current_date)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with recursive settings as (
    select
      month_start_day,
      first_month,
      opening_amount,
      greatest(
        first_month,
        coalesce(
          date_trunc('month', p_month::timestamp)::date,
          public.budget_month_of(p_today, month_start_day)
        )
      ) as month
    from public.budget_settings
  ),
  bounds as (
    select
      settings.*,
      public.budget_month_start(first_month, month_start_day) as counted_from,
      public.budget_month_start(month, month_start_day) as starts_on,
      public.budget_month_start((month + interval '1 month')::date, month_start_day) - 1
        as ends_on
    from settings
  ),
  records as (
    select
      public.budget_month_of(t.transaction_date::date, b.month_start_day) as month,
      t.type,
      t.amount::bigint as amount,
      t.category,
      t.recorded_by,
      (
        select c.pocket_id
        from public.pocket_categories c
        where c.category_key = lower(btrim(t.category))
          and (c.person_id = t.recorded_by or c.person_id is null)
        order by c.person_id nulls last
        limit 1
      ) as pocket_id
    from public.transactions t
    cross join bounds b
    where t.transaction_date::date between b.counted_from and b.ends_on
  ),
  spending as (
    select month, pocket_id, sum(amount)::bigint as amount
    from records
    where type = 'pengeluaran' and pocket_id is not null
    group by month, pocket_id
  ),
  history as (
    select
      p.id,
      p.leftover,
      b.first_month as month,
      0::bigint as carried,
      coalesce(a.amount, 0) as allocated,
      coalesce(s.amount, 0) as spent
    from public.pockets p
    cross join bounds b
    left join public.pocket_allocations a
      on a.pocket_id = p.id and a.month = b.first_month
    left join spending s on s.pocket_id = p.id and s.month = b.first_month
    union all
    select
      h.id,
      h.leftover,
      n.month,
      case
        when h.leftover = 'carry' then greatest(h.carried + h.allocated - h.spent, 0)
        else 0
      end,
      coalesce(a.amount, 0),
      coalesce(s.amount, 0)
    from history h
    cross join bounds b
    cross join lateral (select (h.month + interval '1 month')::date as month) n
    left join public.pocket_allocations a on a.pocket_id = h.id and a.month = n.month
    left join spending s on s.pocket_id = h.id and s.month = n.month
    where h.month < b.month
  ),
  returned as (
    select coalesce(sum(
      h.carried + h.allocated - h.spent
      - case
          when h.leftover = 'carry' then greatest(h.carried + h.allocated - h.spent, 0)
          else 0
        end
    ), 0)::bigint as amount
    from history h
    cross join bounds b
    where h.month < b.month
  ),
  totals as (
    select
      coalesce(sum(amount) filter (where type = 'pemasukan'), 0)::bigint as income,
      coalesce(sum(amount) filter (
        where type = 'pengeluaran' and pocket_id is null
      ), 0)::bigint as unsorted
    from records
  ),
  spent_by as (
    select r.pocket_id, r.recorded_by, sum(r.amount)::bigint as amount
    from records r
    join bounds b on b.month = r.month
    where r.type = 'pengeluaran' and r.pocket_id is not null
    group by r.pocket_id, r.recorded_by
  ),
  unsorted as (
    select min(r.category) as category, sum(r.amount)::bigint as amount
    from records r
    join bounds b on b.month = r.month
    where r.type = 'pengeluaran' and r.pocket_id is null
    group by lower(btrim(r.category))
  ),
  pocket_rows as (
    select
      p.created_at,
      jsonb_build_object(
        'id', p.id,
        'name', p.name,
        'kind', p.kind,
        'ownerId', p.owner_id,
        'leftover', p.leftover,
        'dueDay', p.due_day,
        'dueOn', (
          select min(d)::date
          from generate_series(b.starts_on::timestamp, b.ends_on::timestamp, interval '1 day') d
          where extract(day from d) = least(
            p.due_day,
            extract(day from date_trunc('month', d) + interval '1 month - 1 day')
          )
        ),
        'targetAmount', p.target_amount,
        'categories', coalesce((
          select jsonb_agg(c.category order by c.category)
          from public.pocket_categories c
          where c.pocket_id = p.id
        ), '[]'::jsonb),
        'carried', h.carried,
        'allocated', h.allocated,
        'previousAllocated', coalesce((
          select a.amount
          from public.pocket_allocations a
          where a.pocket_id = p.id and a.month = (b.month - interval '1 month')::date
        ), 0),
        'spent', h.spent,
        'available', h.carried + h.allocated - h.spent,
        'spentBy', coalesce((
          select jsonb_object_agg(s.recorded_by, s.amount)
          from spent_by s
          where s.pocket_id = p.id
        ), '{}'::jsonb)
      ) as pocket
    from public.pockets p
    cross join bounds b
    join history h on h.id = p.id and h.month = b.month
  )
  select jsonb_build_object(
    'month', to_char(b.month, 'YYYY-MM'),
    'firstMonth', to_char(b.first_month, 'YYYY-MM'),
    'monthStartDay', b.month_start_day,
    'openingAmount', b.opening_amount,
    'startsOn', b.starts_on,
    'endsOn', b.ends_on,
    'income', coalesce((
      select sum(r.amount) from records r where r.type = 'pemasukan' and r.month = b.month
    ), 0),
    'isAllocated', exists (
      select 1 from public.pocket_allocations a where a.month = b.month
    ),
    'unassigned', b.opening_amount + t.income - t.unsorted + returned.amount - coalesce((
      select sum(h.allocated) from history h
    ), 0),
    'unsorted', coalesce((
      select jsonb_agg(
        jsonb_build_object('category', u.category, 'amount', u.amount)
        order by u.amount desc
      )
      from unsorted u
    ), '[]'::jsonb),
    'pockets', coalesce((
      select jsonb_agg(pocket order by created_at) from pocket_rows
    ), '[]'::jsonb)
  )
  from bounds b
  cross join totals t
  cross join returned;
$$;

create function public.save_budget_settings(
  p_month_start_day integer,
  p_money_now bigint,
  p_today date default current_date
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_first_month date;
  v_recorded bigint;
begin
  select first_month into v_first_month from public.budget_settings;
  v_first_month := coalesce(
    v_first_month,
    public.budget_month_of(p_today, p_month_start_day)
  );

  select coalesce(sum(case when type = 'pemasukan' then amount else -amount end), 0)
  into v_recorded
  from public.transactions
  where transaction_date::date
    between public.budget_month_start(v_first_month, p_month_start_day) and p_today;

  insert into public.budget_settings (month_start_day, first_month, opening_amount)
  values (p_month_start_day, v_first_month, p_money_now - v_recorded)
  on conflict (id) do update
  set month_start_day = excluded.month_start_day,
      opening_amount = excluded.opening_amount,
      updated_at = now();
end;
$$;

create function public.save_pocket(
  p_id uuid,
  p_name text,
  p_kind text,
  p_owner_id uuid,
  p_leftover text,
  p_due_day integer,
  p_target_amount bigint,
  p_categories text[]
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := p_id;
begin
  if v_id is null then
    insert into public.pockets (name, kind, owner_id, leftover, due_day, target_amount)
    values (btrim(p_name), p_kind, p_owner_id, p_leftover, p_due_day, p_target_amount)
    returning id into v_id;
  else
    update public.pockets
    set name = btrim(p_name),
        kind = p_kind,
        owner_id = p_owner_id,
        leftover = p_leftover,
        due_day = p_due_day,
        target_amount = p_target_amount
    where id = v_id;
    if not found then
      raise exception 'pocket_missing';
    end if;
  end if;

  delete from public.pocket_categories
  where pocket_id = v_id
    or (
      person_id is not distinct from p_owner_id
      and category_key in (select lower(btrim(c)) from unnest(p_categories) c)
    );

  insert into public.pocket_categories (pocket_id, category, person_id)
  select distinct on (lower(btrim(c))) v_id, btrim(c), p_owner_id
  from unnest(p_categories) c
  where btrim(c) <> '';

  return v_id;
end;
$$;

create function public.assign_category(p_category text, p_pocket_id uuid)
returns void
language sql
set search_path = ''
as $$
  insert into public.pocket_categories (pocket_id, category, person_id)
  select p.id, btrim(p_category), p.owner_id
  from public.pockets p
  where p.id = p_pocket_id
  on conflict (category_key, person_id) do update set pocket_id = excluded.pocket_id;
$$;

create function public.save_allocations(p_month date, p_amounts jsonb)
returns void
language sql
set search_path = ''
as $$
  insert into public.pocket_allocations (pocket_id, month, amount)
  select key::uuid, p_month, value::bigint
  from jsonb_each_text(p_amounts)
  on conflict (pocket_id, month)
  do update set amount = excluded.amount, updated_at = now();
$$;

create function public.move_between_pockets(
  p_month date,
  p_from uuid,
  p_to uuid,
  p_amount bigint
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_plan jsonb;
  v_available bigint;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'amount_missing';
  end if;

  perform pg_advisory_xact_lock(hashtext('dw_money_plan'));
  v_plan := public.money_plan(p_month);

  if p_from is null then
    v_available := (v_plan ->> 'unassigned')::bigint;
  else
    select (pocket ->> 'available')::bigint into v_available
    from jsonb_array_elements(v_plan -> 'pockets') pocket
    where pocket ->> 'id' = p_from::text;
  end if;

  if coalesce(v_available, 0) < p_amount then
    raise exception 'not_enough';
  end if;

  insert into public.pocket_allocations (pocket_id, month, amount)
  select id, p_month, change
  from (values (p_from, -p_amount), (p_to, p_amount)) as moves (id, change)
  where id is not null
  on conflict (pocket_id, month) do update
  set amount = public.pocket_allocations.amount + excluded.amount, updated_at = now();
end;
$$;

revoke execute on function
  public.is_household_member(),
  public.budget_month_start(date, integer),
  public.budget_month_of(date, integer),
  public.money_plan(date, date),
  public.save_budget_settings(integer, bigint, date),
  public.save_pocket(uuid, text, text, uuid, text, integer, bigint, text[]),
  public.assign_category(text, uuid),
  public.save_allocations(date, jsonb),
  public.move_between_pockets(date, uuid, uuid, bigint)
from public, anon;

grant execute on function
  public.is_household_member(),
  public.budget_month_start(date, integer),
  public.budget_month_of(date, integer),
  public.money_plan(date, date),
  public.save_budget_settings(integer, bigint, date),
  public.save_pocket(uuid, text, text, uuid, text, integer, bigint, text[]),
  public.assign_category(text, uuid),
  public.save_allocations(date, jsonb),
  public.move_between_pockets(date, uuid, uuid, bigint)
to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table
      public.budget_settings,
      public.pockets,
      public.pocket_categories,
      public.pocket_allocations;
  end if;
end;
$$;
