import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'

export const DENNY = '00000000-0000-4000-8000-000000000001'
export const WULAN = '00000000-0000-4000-8000-000000000002'
export const STRANGER = '00000000-0000-4000-8000-000000000009'

const MIGRATIONS = 'supabase/migrations'

const EXISTING_SCHEMA = `
  create role anon;
  create role authenticated;
  create schema auth;
  grant usage on schema auth, public to anon, authenticated;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
  $$;
  create table public.profiles (id uuid primary key);
  grant select on public.profiles to authenticated;
  insert into public.profiles values ('${DENNY}'), ('${WULAN}');
`

export async function openDatabase(migration: string) {
  const db = new PGlite()
  await db.exec(EXISTING_SCHEMA)
  await db.exec(readFileSync(resolve(process.cwd(), MIGRATIONS, migration), 'utf8'))

  async function as(userId: string) {
    await db.exec(
      `reset role; set request.jwt.claim.sub = '${userId}'; set role authenticated`,
    )
  }

  return { db, as }
}
