create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
grant usage on schema auth, public to anon, authenticated, service_role;

create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

create table public.profiles (
  id uuid primary key,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null,
  initial_balance numeric not null default 0,
  owner_id uuid references public.profiles (id),
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('pemasukan', 'pengeluaran')),
  amount numeric not null check (amount > 0),
  category text not null,
  description text,
  account_id uuid references public.accounts (id),
  recorded_by uuid not null references public.profiles (id),
  transaction_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text not null default 'umum',
  start_at timestamptz not null,
  recurrence text not null default 'sekali',
  daily_times text[],
  is_urgent boolean not null default true,
  is_active boolean not null default true,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  ingredients text,
  is_favorite boolean not null default false,
  created_by uuid not null references public.profiles (id)
);

create table public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  meal_date date not null,
  meal_type text not null,
  menu_description text not null,
  recipe_id uuid references public.recipes (id) on delete set null,
  created_by uuid not null references public.profiles (id),
  unique (meal_date, meal_type)
);

create table public.activity_log (
  id uuid primary key default gen_random_uuid(),
  table_name text not null,
  record_id text not null,
  action text not null,
  actor uuid,
  payload jsonb,
  created_at timestamptz not null default now()
);

create function public.activity_log_trigger() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into public.activity_log (table_name, record_id, action, actor, payload)
  values (tg_table_name, v_row ->> 'id', tg_op, auth.uid(), v_row);
  return null;
end;
$$;

create trigger activity_log_accounts
  after insert or update or delete on public.accounts
  for each row execute function public.activity_log_trigger();

create trigger activity_log_transactions
  after insert or update or delete on public.transactions
  for each row execute function public.activity_log_trigger();

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.transactions enable row level security;
alter table public.reminders enable row level security;

create policy "read profiles" on public.profiles for select to authenticated using (true);
create policy "add own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "change profiles" on public.profiles for update to authenticated using (true);

create policy "read accounts" on public.accounts for select to authenticated using (true);
create policy "add accounts" on public.accounts for insert to authenticated with check (created_by = auth.uid());
create policy "change accounts" on public.accounts for update to authenticated using (true);
create policy "remove accounts" on public.accounts for delete to authenticated using (true);

create policy "read transactions" on public.transactions for select to authenticated using (true);
create policy "add transactions" on public.transactions for insert to authenticated with check (recorded_by = auth.uid());
create policy "change transactions" on public.transactions for update to authenticated using (true);
create policy "remove transactions" on public.transactions for delete to authenticated using (true);

create policy "read reminders" on public.reminders for select to authenticated using (true);
create policy "add reminders" on public.reminders for insert to authenticated with check (created_by = auth.uid());
create policy "change reminders" on public.reminders for update to authenticated using (true);
create policy "remove reminders" on public.reminders for delete to authenticated using (true);

grant all on all tables in schema public to authenticated, service_role;
