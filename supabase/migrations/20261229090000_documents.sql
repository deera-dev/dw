create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 60),
  owner_id uuid references public.profiles (id) on delete set null,
  paths text[] not null check (cardinality(paths) between 1 and 10),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint documents_hold_no_numbers check (
    title !~ '[0-9]([ .-]?[0-9]){8,}' and title !~ '[A-Za-z][ -]?[0-9]{6,}'
  ),
  constraint documents_keep_own_files check (
    array_to_string(paths, ' ', '-')
      ~ ('^(' || id::text || '/[0-9a-f-]{36}\.(jpg|pdf)( |$))+$')
  )
);

alter table public.documents enable row level security;

create policy household_only on public.documents
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.documents from anon, authenticated;
grant select, insert, update, delete on public.documents to authenticated;

create function public.can_open_documents()
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.is_household_member();
$$;

revoke execute on function public.can_open_documents() from public;
grant execute on function public.can_open_documents() to anon, authenticated, service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents', 'documents', false, 10485760, array['image/jpeg', 'application/pdf']
);

create policy documents_read on storage.objects
  for select to authenticated
  using (bucket_id = 'documents' and (select public.can_open_documents()));

create policy documents_add on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|pdf)$'
    and (select public.can_open_documents())
  );

create policy documents_remove on storage.objects
  for delete to authenticated
  using (bucket_id = 'documents' and (select public.can_open_documents()));

create policy documents_household_only on storage.objects
  as restrictive for all to public
  using (bucket_id <> 'documents' or (select public.can_open_documents()))
  with check (bucket_id <> 'documents' or (select public.can_open_documents()));

create function public.stray_document_files()
returns text[]
language sql
stable
set search_path = ''
as $$
  select coalesce(array_agg(o.name), array[]::text[])
  from storage.objects o
  where o.bucket_id = 'documents'
    and o.created_at < now() - interval '1 day'
    and not exists (select 1 from public.documents d where o.name = any (d.paths));
$$;

revoke execute on function public.stray_document_files() from public, anon;
grant execute on function public.stray_document_files() to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.documents;
  end if;
end;
$$;
