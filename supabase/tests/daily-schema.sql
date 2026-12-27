alter table public.profiles
  add column gender text,
  add column daily_water_target_glasses integer not null default 8,
  add column notify_urgent boolean not null default true,
  add column notify_digest boolean not null default true;

create table public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  meal_date date not null,
  meal_type text not null,
  menu_description text not null,
  created_by uuid not null references public.profiles (id),
  unique (meal_date, meal_type)
);

create table public.water_logs (
  id uuid primary key default gen_random_uuid(),
  amount_glasses numeric not null,
  created_by uuid not null references public.profiles (id),
  recorded_at timestamptz not null default now()
);

create table public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles (id),
  recorded_at timestamptz not null default now()
);

create table public.travel_plans (
  id uuid primary key default gen_random_uuid(),
  destination text not null,
  created_by uuid not null references public.profiles (id)
);

create table public.pregnancy_profile (
  id uuid primary key default gen_random_uuid(),
  is_enabled boolean not null default false,
  tracking_mode text not null default 'siklus'
);

grant all on all tables in schema public to authenticated, service_role;

create schema net;
create table net.requests (url text, headers jsonb, body jsonb);
create function net.http_post(url text, headers jsonb, body jsonb, timeout_milliseconds integer)
returns bigint language sql as $$
  insert into net.requests values (url, headers, body);
  select 1::bigint;
$$;
