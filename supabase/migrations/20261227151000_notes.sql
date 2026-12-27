create table public.notes (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(btrim(body)) between 1 and 500),
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  placed_at timestamptz
);

create index notes_open_idx on public.notes (created_at desc) where placed_at is null;

alter table public.notes enable row level security;

create policy "Both people read notes" on public.notes
  for select to authenticated
  using (exists (select 1 from public.profiles where id = (select auth.uid())));

create policy "Add own notes" on public.notes
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()))
  );

create policy "Both people change notes" on public.notes
  for update to authenticated
  using (exists (select 1 from public.profiles where id = (select auth.uid())))
  with check (exists (select 1 from public.profiles where id = (select auth.uid())));

create policy "Both people remove notes" on public.notes
  for delete to authenticated
  using (exists (select 1 from public.profiles where id = (select auth.uid())));

revoke all on public.notes from anon, authenticated;
grant select, insert, delete on public.notes to authenticated;
grant update (body, placed_at) on public.notes to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.notes;
  end if;
end;
$$;
