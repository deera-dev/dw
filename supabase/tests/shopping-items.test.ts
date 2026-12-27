import { expect, test } from 'vitest'
import { DENNY, STRANGER, WULAN } from './database'
import { db, openTestDatabase } from './money-plan-steps'

openTestDatabase()

const count = () => db.value<number>('select count(*)::int from shopping_items')

test('both people share one list and a stranger sees nothing', async () => {
  await db.as(DENNY)
  await db.run("insert into shopping_items (title) values ('Telur')")
  await db.as(WULAN)
  await db.run('update shopping_items set is_done = true')
  expect(await db.value('select is_done from shopping_items')).toBe(true)
  await db.as(STRANGER)
  expect(await count()).toBe(0)
  await expect(
    db.run("insert into shopping_items (title) values ('Garam')"),
  ).rejects.toThrow()
})

test('cannot be opened without a login', async () => {
  const canRead = await db.value(
    "select has_table_privilege('anon', 'public.shopping_items', 'select')",
  )
  expect(canRead).toBe(false)
})
