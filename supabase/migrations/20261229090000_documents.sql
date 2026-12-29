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

create table public.document_pin (
  id boolean primary key default true check (id),
  pin_hash text not null,
  changed_by uuid references public.profiles (id) on delete set null,
  changed_at timestamptz not null default now()
);

create table public.document_pin_tries (
  person_id uuid primary key references public.profiles (id) on delete cascade,
  wrong_tries integer not null default 0,
  locked_until timestamptz
);

create table public.document_unlocks (
  session_id text primary key,
  person_id uuid not null references public.profiles (id) on delete cascade,
  open_until timestamptz not null
);

alter table public.document_pin enable row level security;
alter table public.document_pin_tries enable row level security;
alter table public.document_unlocks enable row level security;

create policy household_only on public.document_pin
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_only on public.document_pin_tries
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_only on public.document_unlocks
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.document_pin, public.document_pin_tries, public.document_unlocks
  from anon, authenticated;

create function public.can_open_documents()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_household_member() and exists (
    select 1 from public.document_unlocks u
    where u.session_id = auth.jwt() ->> 'session_id'
      and u.person_id = auth.uid()
      and u.open_until > now()
  );
$$;

create function public.has_fresh_login()
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from jsonb_array_elements(
      case jsonb_typeof(auth.jwt() -> 'amr') when 'array' then auth.jwt() -> 'amr' end
    ) as m (method)
    where m.method ->> 'method' = 'password'
      and to_timestamp((m.method ->> 'timestamp')::bigint) > now() - interval '5 minutes'
  );
$$;

create function public.document_access()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_household_member() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'hasPin', exists (select 1 from public.document_pin),
    'changedBy', (select changed_by from public.document_pin),
    'changedAt', (select changed_at from public.document_pin),
    'openSeconds', case when public.can_open_documents() then (
      select ceil(extract(epoch from u.open_until - now()))::integer
      from public.document_unlocks u
      where u.session_id = auth.jwt() ->> 'session_id'
    ) else 0 end,
    'lockedSeconds', coalesce((
      select greatest(ceil(extract(epoch from t.locked_until - now()))::integer, 0)
      from public.document_pin_tries t
      where t.person_id = auth.uid()
    ), 0)
  );
end;
$$;

create function public.check_document_pin(p_pin text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tries public.document_pin_tries;
begin
  insert into public.document_pin_tries (person_id) values (auth.uid())
  on conflict do nothing;
  select * into v_tries from public.document_pin_tries
  where person_id = auth.uid() for update;

  if v_tries.locked_until > now() then
    return 'locked';
  end if;
  if exists (
    select 1 from public.document_pin
    where pin_hash = extensions.crypt(coalesce(p_pin, ''), pin_hash)
  ) then
    delete from public.document_pin_tries where person_id = auth.uid();
    return 'right';
  end if;

  v_tries.wrong_tries := v_tries.wrong_tries + 1;
  update public.document_pin_tries
  set wrong_tries = v_tries.wrong_tries,
    locked_until = case when v_tries.wrong_tries % 5 = 0 then now() + least(
      interval '5 minutes' * power(2, least(v_tries.wrong_tries / 5 - 1, 10)),
      interval '1 hour'
    ) end
  where person_id = auth.uid();
  return case when v_tries.wrong_tries % 5 = 0 then 'locked' else 'wrong' end;
end;
$$;

create function public.open_documents_here()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.document_unlocks where open_until < now();
  insert into public.document_unlocks (session_id, person_id, open_until)
  values (auth.jwt() ->> 'session_id', auth.uid(), now() + interval '5 minutes')
  on conflict (session_id) do update
  set person_id = excluded.person_id, open_until = excluded.open_until;
end;
$$;

create function public.unlock_documents(p_pin text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_answer text;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  v_answer := public.check_document_pin(p_pin);
  if v_answer = 'right' then
    perform public.open_documents_here();
  end if;
  return v_answer;
end;
$$;

create function public.set_document_pin(p_new text, p_current text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_answer text;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_new !~ '^[0-9]{6}$' or p_new is null then
    raise exception 'pin_wrong' using errcode = '22023';
  end if;
  if p_new ~ '^(.)\1{5}$'
    or strpos('01234567890', p_new) > 0
    or strpos('09876543210', p_new) > 0
  then
    return 'easy';
  end if;

  perform pg_advisory_xact_lock(hashtext('document_pin'));
  if exists (select 1 from public.document_pin) then
    if p_current is not null then
      v_answer := public.check_document_pin(p_current);
      if v_answer <> 'right' then
        return v_answer;
      end if;
    elsif not public.has_fresh_login() then
      return 'login';
    end if;
  end if;

  insert into public.document_pin (pin_hash, changed_by)
  values (extensions.crypt(p_new, extensions.gen_salt('bf', 10)), auth.uid())
  on conflict (id) do update
  set pin_hash = excluded.pin_hash, changed_by = excluded.changed_by, changed_at = now();
  delete from public.document_pin_tries where true;
  delete from public.document_unlocks where true;
  perform public.open_documents_here();
  return 'right';
end;
$$;

revoke execute on function
  public.can_open_documents(),
  public.has_fresh_login(),
  public.document_access(),
  public.check_document_pin(text),
  public.open_documents_here(),
  public.unlock_documents(text),
  public.set_document_pin(text, text)
from public, anon, authenticated;
grant execute on function public.can_open_documents() to anon, authenticated, service_role;
grant execute on function
  public.document_access(),
  public.unlock_documents(text),
  public.set_document_pin(text, text)
to authenticated;

create policy documents_change on public.documents
  as restrictive for update to authenticated
  using ((select public.can_open_documents()))
  with check ((select public.can_open_documents()));

create policy documents_delete on public.documents
  as restrictive for delete to authenticated
  using ((select public.can_open_documents()));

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
    and (select public.is_household_member())
  );

create policy documents_remove on storage.objects
  for delete to authenticated
  using (bucket_id = 'documents' and (select public.can_open_documents()));

create policy documents_household_only on storage.objects
  as restrictive for all to public
  using (bucket_id <> 'documents' or (select public.can_open_documents()))
  with check (bucket_id <> 'documents' or (select public.is_household_member()));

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
