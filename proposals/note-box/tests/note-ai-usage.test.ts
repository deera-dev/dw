import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, expect, test } from 'vitest'

const DENNY = '00000000-0000-4000-8000-000000000001'
const STRANGER = '00000000-0000-4000-8000-000000000009'
const MIGRATION = 'proposals/note-box/migrations/20261227150000_note_ai_usage.sql'

const EXISTING_SCHEMA = `
  create role anon;
  create role authenticated;
  create schema auth;
  grant usage on schema auth, public to anon, authenticated;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.user_id', true), '')::uuid;
  $$;
  create table public.profiles (id uuid primary key);
  insert into public.profiles values ('${DENNY}');
`

const db = new PGlite()

async function as(userId: string) {
  await db.exec(`reset role; set request.user_id = '${userId}'; set role authenticated`)
}

async function claim() {
  const { rows } = await db.query<{ allowed: boolean }>(
    'select public.claim_note_ai_call() as allowed',
  )
  return rows[0]?.allowed
}

beforeAll(async () => {
  await db.exec(EXISTING_SCHEMA)
  await db.exec(readFileSync(resolve(process.cwd(), MIGRATION), 'utf8'))
})

test('a day has a hundred calls for the two accounts together', async () => {
  await as(DENNY)
  expect(await claim()).toBe(true)
  await db.exec('reset role; update public.note_ai_usage set calls = 99')
  await as(DENNY)
  expect(await claim()).toBe(true)
  expect(await claim()).toBe(false)
  await db.exec('reset role; update public.note_ai_usage set day = day - 1')
  await as(DENNY)
  expect(await claim()).toBe(true)
})

test('nobody else can use a call, and nobody can change the count', async () => {
  await as(STRANGER)
  await expect(claim()).rejects.toThrow('Only the two accounts')
  await as(DENNY)
  await expect(db.query('select * from public.note_ai_usage')).rejects.toThrow()
  await expect(db.query('delete from public.note_ai_usage')).rejects.toThrow()
})
