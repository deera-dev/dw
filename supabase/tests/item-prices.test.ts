import { expect, test } from 'vitest'
import { DENNY, STRANGER } from './database'
import { openEntryDatabase, send } from './money-entry-steps'
import { db } from './money-plan-steps'

openEntryDatabase()

type Item = {
  name: string
  listName?: string | null
  quantity?: number
  unit?: 'piece' | 'kg'
  total: number
}

const keep = (entryId: string, items: Item[]) =>
  db.run('select record_receipt_items($1, $2)', [
    entryId,
    JSON.stringify(
      items.map((item) => ({ listName: null, quantity: 1, unit: 'piece', ...item })),
    ),
  ])

const prices = () =>
  db.value<Record<string, number>>(
    "select coalesce(jsonb_object_agg(title, price), '{}') from latest_item_prices()",
  )

const receipt = (day: string) =>
  send({ source: 'statement', occurred_at: `2026-12-${day}T10:00:00+07:00` })

test('keeps the price of one piece or one kilo', async () => {
  const { entry_id: id } = await receipt('10')
  await keep(id, [
    { name: 'Susu', quantity: 2, total: 37_000 },
    { name: 'Jeruk', quantity: 0.45, unit: 'kg', total: 13_500 },
    { name: 'Rusak', quantity: 0, total: 9_000 },
    { name: ' ', total: 5_000 },
    { name: 'Kantong', total: 0 },
  ])
  expect(await prices()).toEqual({ Susu: 18_500, Jeruk: 30_000 })
  expect(
    await db.value("select total from latest_item_prices() where title = 'Jeruk'"),
  ).toBe(13_500)
})

test('the newest price counts, and an undone receipt no longer does', async () => {
  const older = await receipt('08')
  const newer = await receipt('10')
  await keep(newer.entry_id, [{ name: 'telur', total: 30_000 }])
  await keep(older.entry_id, [{ name: 'Telur', total: 28_000 }])
  expect(await prices()).toEqual({ telur: 30_000 })
  await db.run('select undo_money_entry($1)', [newer.entry_id])
  expect(await prices()).toEqual({ Telur: 28_000 })
})

test('takes what was on the list off it, once', async () => {
  await db.run(
    `insert into shopping_items (title, created_at) values
     ('Telur satu papan', '2026-12-10T19:00:00+07:00'), ('Sabun', '2026-12-09T08:00:00+07:00')`,
  )
  const { entry_id: id } = await receipt('10')
  const items = [{ name: 'Telur ayam', listName: 'Telur satu papan', total: 28_000 }]
  await keep(id, items)
  await keep(id, items)
  expect(await prices()).toEqual({ 'Telur satu papan': 28_000 })
  expect(
    await db.value(
      'select jsonb_agg(title) from shopping_items where cleared_at is null',
    ),
  ).toEqual(['Sabun'])
  expect(
    await db.value(
      `select jsonb_agg(s.title) from shopping_items s
       join item_prices p on p.title = s.title and p.created_at = s.cleared_at`,
    ),
  ).toEqual(['Telur satu papan'])
})

test('an older receipt leaves what was put on the list later', async () => {
  await db.run(
    "insert into shopping_items (title, created_at) values ('Telur', '2026-12-11T00:30:00+07:00')",
  )
  const { entry_id: id } = await receipt('10')
  await keep(id, [{ name: 'Telur ayam', listName: 'Telur', total: 28_000 }])
  expect(await prices()).toEqual({ Telur: 28_000 })
  expect(
    await db.value('select count(*)::int from shopping_items where cleared_at is null'),
  ).toBe(1)
})

test('a stranger can neither read nor add prices', async () => {
  const { entry_id: id } = await receipt('10')
  await keep(id, [{ name: 'Telur', total: 28_000 }])
  await db.as(STRANGER)
  await keep(id, [{ name: 'Garam', total: 5_000 }])
  expect(await prices()).toEqual({})
  await db.as(DENNY)
  expect(await prices()).toEqual({ Telur: 28_000 })
})
