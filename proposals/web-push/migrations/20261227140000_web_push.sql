create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%'),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create index push_subscriptions_profile_id_idx on public.push_subscriptions (profile_id);

alter table public.push_subscriptions enable row level security;

create policy "Read own push subscriptions" on public.push_subscriptions
  for select to authenticated using ((select auth.uid()) = profile_id);

create policy "Add own push subscriptions" on public.push_subscriptions
  for insert to authenticated with check ((select auth.uid()) = profile_id);

create policy "Remove own push subscriptions" on public.push_subscriptions
  for delete to authenticated using ((select auth.uid()) = profile_id);

revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, delete on public.push_subscriptions to authenticated;
grant select, delete on public.push_subscriptions to service_role;

create table public.push_deliveries (
  subscription_id uuid not null references public.push_subscriptions (id) on delete cascade,
  message_key text not null,
  sent_at timestamptz not null default now(),
  primary key (subscription_id, message_key)
);

alter table public.push_deliveries enable row level security;

revoke all on public.push_deliveries from anon, authenticated;
grant select, insert, delete on public.push_deliveries to service_role;
