import { resolve } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import {
  DENNY,
  openDatabase,
  STRANGER,
  type TestDatabase,
  WULAN,
} from '../../../supabase/tests/database'

const FOLDER = resolve(process.cwd(), 'proposals/household-only')

let db: TestDatabase

const rows = (table: string) => db.value<number>(`select count(*)::int from ${table}`)

async function withoutLogin() {
  await db.run('reset role')
  await db.run("set local request.user_id = ''")
  await db.run('set local role anon')
}

beforeEach(async () => {
  db = await openDatabase([
    resolve(FOLDER, 'tests/open-schema.sql'),
    resolve(FOLDER, 'migrations/20261227170000_household_only.sql'),
  ])
  await db.run('begin')
})

afterEach(() => db.close())

test.each([DENNY, WULAN])(
  'both of us keep seeing and changing everything',
  async (person) => {
    await db.as(person)
    expect(await rows('accounts')).toBe(1)
    expect(await rows('v_accounts')).toBe(1)
    expect(await rows('open_logs')).toBe(2)
    await db.run('insert into open_logs values (3)')
    await db.run('delete from open_logs where id = 1')
    expect(await rows('open_logs')).toBe(2)
  },
)

test('another account that can sign in sees nothing', async () => {
  await db.as(STRANGER)
  expect(await rows('accounts')).toBe(0)
  expect(await rows('v_accounts')).toBe(0)
  expect(await rows('open_logs')).toBe(0)
  await expect(db.run('insert into open_logs values (3)')).rejects.toThrow('row-level')
})

test('nothing is readable without a login, even with the right to look', async () => {
  await withoutLogin()
  expect(await rows('open_logs')).toBe(0)
  await expect(rows('v_accounts')).rejects.toThrow('permission denied')
})
