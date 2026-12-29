create table if not exists public.travel_plans (
  id uuid primary key default gen_random_uuid(),
  destination text not null,
  created_by uuid not null references public.profiles (id)
);

alter table public.travel_plans
  add column status text not null default 'rencana',
  add column planned_date date;

create table public.travel_checklist_items (
  id uuid primary key default gen_random_uuid(),
  travel_plan_id uuid not null references public.travel_plans (id),
  title text not null,
  is_done boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.saved_places (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  latitude double precision not null,
  longitude double precision not null,
  created_at timestamptz not null default now()
);

grant all on all tables in schema public to authenticated, service_role;
