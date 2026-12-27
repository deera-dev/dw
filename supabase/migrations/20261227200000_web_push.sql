create table public.push_settings (
  id boolean primary key default true check (id),
  public_key text,
  private_key text,
  cron_secret text not null
    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  check ((public_key is null) = (private_key is null))
);

insert into public.push_settings default values;

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%'),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create index push_subscriptions_profile_id_idx on public.push_subscriptions (profile_id);

create table public.push_deliveries (
  subscription_id uuid not null references public.push_subscriptions (id) on delete cascade,
  message_key text not null,
  sent_at timestamptz not null default now(),
  primary key (subscription_id, message_key)
);

alter table public.push_settings enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.push_deliveries enable row level security;

create policy household_members on public.push_settings
  as restrictive for all to public
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_members on public.push_subscriptions
  as restrictive for all to public
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_members on public.push_deliveries
  as restrictive for all to public
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy own_phones on public.push_subscriptions
  for all to authenticated
  using ((select auth.uid()) = profile_id)
  with check ((select auth.uid()) = profile_id);

revoke all on public.push_settings from anon, authenticated;
revoke all on public.push_subscriptions from anon, authenticated;
revoke all on public.push_deliveries from anon, authenticated;
grant select, insert, delete on public.push_subscriptions to authenticated;
grant select, update on public.push_settings to service_role;
grant select, delete on public.push_subscriptions to service_role;
grant select, insert, delete on public.push_deliveries to service_role;

create function public.push_public_key()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select public_key from public.push_settings
  where (select public.is_household_member());
$$;

revoke execute on function public.push_public_key() from public, anon;
grant execute on function public.push_public_key() to authenticated;

do $$
declare
  v_function regprocedure;
begin
  for v_function in
    select oid from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'f_upcoming_reminders'
  loop
    execute format('grant execute on function %s to service_role', v_function);
  end loop;
end;
$$;
