create schema storage;
grant usage on schema storage to anon, authenticated, service_role;

create table storage.buckets (
  id text primary key,
  name text not null unique,
  public boolean default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);

create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name text,
  created_at timestamptz default now(),
  unique (bucket_id, name)
);

alter table storage.buckets enable row level security;
alter table storage.objects enable row level security;
grant all on storage.buckets, storage.objects to anon, authenticated, service_role;

create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb;
$$;

create schema extensions;
grant usage on schema extensions to anon, authenticated, service_role;

create function extensions.gen_salt(p_kind text, p_rounds integer)
returns text language sql as $$
  select left(md5(random()::text), 8);
$$;

create function extensions.crypt(p_secret text, p_salt text)
returns text language sql immutable as $$
  select left(p_salt, 8) || md5(left(p_salt, 8) || p_secret);
$$;
