import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest'
import { DENNY, openDatabase, type TestDatabase, WULAN } from './database'
import { addBothPhones, addSpending, noticesFor, readFacts } from './notification-steps'

let db: TestDatabase

beforeAll(async () => {
  db = await openDatabase(['daily-schema.sql'])
})
beforeEach(async () => {
  await db.run('begin')
  await addBothPhones(db)
})
afterEach(() => db.run('rollback'))
afterAll(() => db.close())

test('a saved transaction becomes one event with its details', async () => {
  await db.as(DENNY)
  await addSpending(db)
  const { events } = await readFacts(db)
  expect(events).toMatchObject([
    {
      kind: 'transaction',
      actor: DENNY,
      actorName: 'denny',
      direction: 'out',
      amount: 25_000,
      title: 'Kopi',
    },
  ])
})

test('what the bank mail saves belongs to nobody', async () => {
  await db.run('reset role')
  await db.run(
    `insert into transactions (type, amount, category, recorded_by)
     values ('pemasukan', 9000, 'Gaji', $1)`,
    [DENNY],
  )
  expect((await readFacts(db)).events).toMatchObject([{ actor: null, title: 'Gaji' }])
})

test('something undone before it is sent is not told', async () => {
  await db.as(DENNY)
  await addSpending(db)
  await db.run('delete from transactions')
  expect((await readFacts(db)).events).toEqual([])
})

test('several changes at once wake the sender once', async () => {
  await db.as(DENNY)
  for (const title of ['Telur', 'Susu', 'Roti']) {
    await db.run('insert into shopping_items (title) values ($1)', [title])
  }
  await db.run('reset role')
  expect(await db.value('select count(*)::int from push_events')).toBe(3)
  expect(await db.value('select count(*)::int from net.requests')).toBe(1)
  expect(await db.value('select body from net.requests')).toEqual({ wait: true })
})

test('the list is done when its last item is bought', async () => {
  await db.as(WULAN)
  await db.run("insert into shopping_items (title) values ('Telur'), ('Susu')")
  await db.run("update shopping_items set is_done = true where title = 'Telur'")
  const kinds = async () => (await readFacts(db)).events.map(({ kind }) => kind)
  expect(await kinds()).toEqual(['shopping'])
  await db.as(WULAN)
  await db.run('update shopping_items set is_done = true')
  expect(await kinds()).toEqual(['shopping_done'])
})

test('a purchase is told when it is asked and when it is answered', async () => {
  await db.as(DENNY)
  const id = await db.value(
    `insert into purchases (name, price, category, status)
     values ('Kipas', 300000, 'Rumah', 'asking') returning id`,
  )
  expect((await readFacts(db)).events).toMatchObject([
    { kind: 'purchase_asking', actor: DENNY, amount: 300_000, title: 'Kipas' },
  ])
  await db.as(WULAN)
  await db.run('select answer_purchase($1, true)', [id])
  expect((await readFacts(db)).events).toMatchObject([
    { kind: 'purchase_agreed', actor: WULAN, title: 'Kipas' },
  ])
})

test('meals, reminders, trips and notes are told too', async () => {
  await db.as(WULAN)
  await db.run(
    `insert into meal_plans (meal_date, meal_type, menu_description, created_by)
     values (current_date + 1, 'malam', 'Soto', auth.uid())`,
  )
  await db.run(
    "insert into reminders (title, start_at, created_by) values ('Vaksin', now(), auth.uid())",
  )
  await db.run(
    "insert into travel_plans (destination, created_by) values ('Bandung', auth.uid())",
  )
  await db.run("insert into notes (body) values ('Rahasia')")
  const { events } = await readFacts(db)
  expect(events.map(({ kind, title }) => [kind, title])).toEqual([
    ['meal', 'Soto'],
    ['reminder', 'Vaksin'],
    ['trip', 'Bandung'],
    ['note', undefined],
  ])
  expect(JSON.stringify(events)).not.toContain('Rahasia')
})

test('a changed menu is told, the same menu is not', async () => {
  const plan = (menu: string) =>
    db.run(
      `insert into meal_plans (meal_date, meal_type, menu_description, created_by)
       values (current_date + 1, 'malam', $1, auth.uid())
       on conflict (meal_date, meal_type)
       do update set menu_description = excluded.menu_description`,
      [menu],
    )
  await db.as(WULAN)
  await plan('Soto')
  await plan('Soto')
  await plan('Rawon')
  const { events } = await readFacts(db)
  expect(events.map(({ title }) => title)).toEqual(['Rawon', 'Rawon'])
})

test('a list finished in one go is told in one line', async () => {
  await db.as(DENNY)
  await db.run("insert into shopping_items (title) values ('Telur'), ('Susu')")
  await db.run('update shopping_items set is_done = true')
  const facts = await readFacts(db)
  expect(facts.events.map(({ kind }) => kind)).toEqual(['shopping_done', 'shopping_done'])
  expect(noticesFor(WULAN, facts)).toEqual([
    'Belanjaan beres: Semua di daftar udah dibeli.',
  ])
  expect(noticesFor(DENNY, facts)).toEqual([])
})

test('a broken sender never stops a save', async () => {
  await db.run('reset role')
  await db.run('drop function net.http_post')
  await db.as(DENNY)
  await addSpending(db)
  expect(await db.value('select count(*)::int from transactions')).toBe(1)
})
