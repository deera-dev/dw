create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
grant usage on schema auth, public to anon, authenticated, service_role;

create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.user_id', true), '')::uuid;
$$;

create table public.profiles (
  id uuid primary key,
  name text not null
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null,
  initial_balance bigint not null default 0,
  owner_id uuid references public.profiles (id),
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('pemasukan', 'pengeluaran')),
  amount bigint not null check (amount > 0),
  category text not null,
  description text,
  account_id uuid references public.accounts (id),
  recorded_by uuid not null references public.profiles (id),
  transaction_date date not null default current_date,
  created_at timestamptz not null default now()
);

grant all on all tables in schema public to authenticated, service_role;
