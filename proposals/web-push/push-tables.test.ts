import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest'
import {
  DENNY,
  openDatabase,
  STRANGER,
  type TestDatabase,
  WULAN,
} from '../../supabase/tests/database'

let db: TestDatabase

beforeAll(async () => {
  db = await openDatabase([], 'proposals/web-push/migrations/20261227180000_web_push.sql')
})
beforeEach(() => db.run('begin'))
afterEach(() => db.run('rollback'))
afterAll(() => db.close())

const addPhone = (endpoint: string) =>
  db.run(
    "insert into push_subscriptions (endpoint, p256dh, auth) values ($1, 'key', 'auth')",
    [endpoint],
  )
const countPhones = () => db.value('select count(*)::int from push_subscriptions')

test('each person only sees and removes their own phones', async () => {
  await db.as(DENNY)
  await addPhone('https://push.example.com/one')
  await db.as(WULAN)
  expect(await countPhones()).toBe(0)
  await db.run('delete from push_subscriptions')
  await db.as(DENNY)
  expect(await countPhones()).toBe(1)
})

test('a stranger cannot add a phone', async () => {
  await db.as(STRANGER)
  await expect(addPhone('https://push.example.com/one')).rejects.toThrow()
})

test('only the household can read the public key', async () => {
  await db.run("update push_settings set public_key = 'public', private_key = 'private'")
  await db.as(WULAN)
  expect(await db.value('select push_public_key()')).toBe('public')
  await db.as(STRANGER)
  expect(await db.value('select push_public_key()')).toBeNull()
})

test.each(['push_settings', 'push_deliveries'])(
  'nobody who is signed in can open %s',
  async (table) => {
    await db.as(DENNY)
    await expect(db.run(`select * from ${table}`)).rejects.toThrow('permission denied')
  },
)

test('nothing is open without a login', async () => {
  const open = await db.value(`
    select count(*)::int from unnest(array[
      has_function_privilege('anon', 'push_public_key()', 'execute'),
      has_table_privilege('anon', 'push_settings', 'select'),
      has_table_privilege('anon', 'push_subscriptions', 'select, insert, delete'),
      has_table_privilege('anon', 'push_deliveries', 'select')
    ]) as is_open where is_open`)
  expect(open).toBe(0)
})
