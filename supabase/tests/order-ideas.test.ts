import { expect, test } from 'vitest'
import { DENNY, STRANGER } from './database'
import { openEntryDatabase, send } from './money-entry-steps'
import { addPocket, allocate, db, start } from './money-plan-steps'

openEntryDatabase(['daily-schema.sql'])

type Idea = { name: string; kind: string; price: number | null; dishes: string[] }
type Ideas = {
  meal: string
  askAt: string
  isChosen: boolean
  room: number | null
  ideas: Idea[]
}

const NOON = '2026-12-20 11:00+07'

const ideas = (now = NOON) => db.value<Ideas>('select order_ideas($1)', [now])

const names = async (now = NOON) => (await ideas(now)).ideas.map(({ name }) => name)

const ate = (merchant: string, day: string, patch = {}) =>
  send({
    merchant,
    category: 'Makan',
    occurred_at: `2026-12-${day}T12:30:00+07:00`,
    ...patch,
  })

async function ordered(shop: string, day: string, dishes: string[], total = 40_000) {
  await db.run('reset role')
  await db.run(
    'insert into food_orders (shop, dishes, total, ordered_at) values ($1, $2, $3, $4)',
    [shop, dishes, total, `2026-12-${day} 12:30+07`],
  )
  await db.as(DENNY)
}

test('three places they like, none from the last days, and nothing made up', async () => {
  expect((await ideas()).ideas).toEqual([])
  await ate('Warung A', '01')
  await ate('Warung A', '05')
  await ate('Warung A', '09')
  await ate('Warung B', '10')
  await ate('Warung C', '19')
  await ate('Toko Buku', '02', { category: 'Buku' })
  await ate('Warung D', '12')
  await ate('Warung E', '13')
  expect(await names()).toEqual(['Warung A', 'Warung B', 'Warung D'])
})

test('knows the dishes of a real order, and counts its payment once', async () => {
  await ordered('Warung A', '10', ['Nasi ayam', 'Es teh'], 42_000)
  await ordered('Warung A', '14', ['Nasi ayam'], 38_000)
  await ate('warung a', '14', { amount: 38_000 })
  expect((await ideas()).ideas).toEqual([
    expect.objectContaining({
      name: 'Warung A',
      kind: 'shop',
      price: 40_000,
      dishes: ['Nasi ayam', 'Es teh'],
    }),
  ])
})

test('leaves out what costs more than the food money left', async () => {
  await start({ firstMonth: '2026-12-01', opening: 200_000 })
  await addPocket('Makan')
  await allocate('2026-12-01', {
    [await db.value<string>('select id from pockets')]: 200_000,
  })
  await db.run(
    `insert into transactions (type, amount, category, recorded_by, transaction_date)
     values ('pengeluaran', 1000, 'Makan', auth.uid(), '2026-11-01')`,
  )
  await ate('Mahal', '05', { amount: 120_000 })
  await ate('Murah', '06', { amount: 20_000 })
  const answer = await ideas()
  expect(answer.room).toBeLessThan(120_000)
  expect(answer.ideas.map(({ name }) => name)).toEqual(['Murah'])
})

test('fills up with dishes they know, and not with what they just ate', async () => {
  await ate('Warung A', '05')
  await db.run(
    `insert into recipes (name, created_by)
     select n, auth.uid() from unnest(array['Soto', 'Rendang', 'Pecel']) n`,
  )
  await db.run(
    `insert into meal_plans (meal_date, meal_type, menu_description, created_by)
     values ('2026-12-19', 'siang', 'Pecel', auth.uid())`,
  )
  expect((await ideas()).ideas).toMatchObject([
    { name: 'Warung A', kind: 'shop' },
    { name: 'Rendang', kind: 'dish', price: null },
    { name: 'Soto', kind: 'dish' },
  ])
})

test('not this one hides it for a week, three times for much longer', async () => {
  for (const [index, name] of ['A', 'B', 'C', 'D'].entries()) {
    await ate(`Warung ${name}`, `0${index + 1}`)
  }
  const skip = (day: string) =>
    db.run("insert into order_skips values ('warung a', $1)", [`2026-12-${day}`])
  expect(await names()).toContain('Warung A')
  await skip('20')
  expect(await names()).toEqual(['Warung B', 'Warung C', 'Warung D'])
  expect(await names('2026-12-28 11:00+07')).toContain('Warung A')
  await skip('01')
  await skip('08')
  expect(await names('2026-12-28 11:00+07')).not.toContain('Warung A')
  await db.run("select skip_order_idea(' Warung B ')")
  expect(
    await db.value("select count(*)::int from order_skips where choice = 'warung b'"),
  ).toBe(1)
})

test('learns when to ask, and knows when the meal is chosen', async () => {
  expect(await ideas()).toMatchObject({ meal: 'siang', askAt: '11:00', isChosen: false })
  expect(await ideas('2026-12-20 17:30+07')).toMatchObject({
    meal: 'malam',
    askAt: '17:00',
  })
  for (const day of ['03', '05', '09']) await ate('Warung A', day)
  expect((await ideas()).askAt).toBe('12:00')
  await db.run(
    `insert into meal_plans (meal_date, meal_type, menu_description, created_by, is_ordered)
     values ('2026-12-20', 'siang', 'Warung A', auth.uid(), true)`,
  )
  expect((await ideas()).isChosen).toBe(true)
  expect(await db.value("select count(*)::int from known_dishes('2026-12-20')")).toBe(0)
})

test('the server reads everything at once, a stranger nothing', async () => {
  await db.run('reset role')
  await db.run('select fill_in($1)', [NOON])
  await db.run('set local role service_role')
  expect(await db.value('select automation_report($1)', [NOON])).toMatchObject({
    menu: { status: 'needs_dishes' },
    staples: { ask: 'Galon' },
    order: { meal: 'siang' },
  })
  await db.as(DENNY)
  await ate('Warung A', '05')
  await db.as(STRANGER)
  expect((await ideas()).ideas).toEqual([])
  await expect(db.run('select automation_report()')).rejects.toThrow(/permission denied/)
})
