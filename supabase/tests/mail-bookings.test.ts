import { expect, test } from 'vitest'
import { STRANGER } from './database'
import {
  answer,
  bill,
  dayFromNow,
  db,
  deliver,
  digest,
  items,
  openItemDatabase,
  reminders,
} from './mail-item-steps'

openItemDatabase()

const order = async (state: string, patch: Record<string, unknown> = {}) => ({
  kind: 'order',
  state,
  label: 'Pasar Contoh',
  ref: await digest('order-1'),
  title: 'Toko Satu',
  amount: 85_000,
  paysCash: true,
  ...patch,
})

const ticket = async (patch: Record<string, unknown> = {}) => ({
  kind: 'trip',
  state: 'open',
  label: 'Tiket Contoh',
  title: 'Kereta A ke B',
  ref: await digest('ticket-1'),
  day: dayFromNow(1),
  startsAt: `${dayFromNow(1)}T09:30:00+07:00`,
  place: 'Stasiun A',
  ...patch,
})

test('a parcel follows its mails and never becomes a reminder', async () => {
  await deliver({ items: [await order('open')] })
  await deliver({ items: [await order('done', { paysCash: false, title: null })] })
  await deliver({ items: [await order('open')] })
  expect(await items()).toMatchObject([{ status: 'done', title: 'Toko Satu' }])
  expect(await reminders()).toEqual([])
})

test('a ticket is one reminder that moves with a later mail', async () => {
  await deliver({ items: [await ticket()] })
  const startsAt = `${dayFromNow(2)}T10:00:00+07:00`
  await deliver({ items: [await ticket({ day: dayFromNow(2), startsAt })] })
  const [reminder, ...others] = await reminders()
  expect(others).toEqual([])
  expect(reminder).toMatchObject({ title: 'Kereta A ke B', category: 'umum' })
  expect(new Date(reminder?.start_at ?? '')).toEqual(new Date(startsAt))
})

test('an older mail that comes late changes nothing', async () => {
  await deliver({ items: [await ticket()] })
  const told_at = new Date(Date.now() - 7_200_000).toISOString()
  await deliver({
    told_at,
    items: [await ticket({ day: dayFromNow(9), startsAt: null })],
  })
  expect(await items()).toMatchObject([{ day: dayFromNow(1) }])
})

test('a cancelled booking takes every part and its reminder away', async () => {
  await deliver({
    items: [
      await ticket(),
      await ticket({ part: 1, day: dayFromNow(3), startsAt: null }),
    ],
  })
  expect(await reminders()).toHaveLength(2)
  await deliver({ items: [await ticket({ state: 'cancelled' })] })
  expect((await items()).map(({ status }) => status)).toEqual(['cancelled', 'cancelled'])
  expect((await reminders()).some(({ is_active }) => is_active)).toBe(false)
})

test('an unclear day is asked once and the answer stays', async () => {
  const choices = [dayFromNow(3), dayFromNow(30)]
  const unclear = await ticket({ day: null, startsAt: null, choices })
  await deliver({ items: [unclear] })
  const [own] = await items()
  expect(own).toMatchObject({ status: 'asking', choices })
  await answer(own?.id, 'open', dayFromNow(3))
  await deliver({ items: [unclear] })
  expect(await items()).toMatchObject([{ status: 'open', day: dayFromNow(3) }])
  expect(await reminders()).toHaveLength(1)
})

test('the place goes to the reminder once reminders can hold it, except for a visit', async () => {
  await db.run('reset role')
  await db.run('alter table reminders add column place text')
  const visit = { kind: 'appointment', title: 'Janji dokter', place: 'Klinik Contoh' }
  await deliver({
    items: [await ticket(), await ticket({ ...visit, ref: await digest('visit') })],
  })
  expect(
    await db.value('select jsonb_agg(place order by category desc) from reminders'),
  ).toEqual(['Stasiun A', null])
})

test('the pushes get what is near, without the place of a visit', async () => {
  const visit = { kind: 'appointment', title: 'Janji dokter', place: 'Klinik Contoh' }
  await deliver({
    items: [
      bill({ day: dayFromNow(2) }),
      bill({ label: 'Air Contoh', day: dayFromNow(4) }),
      bill({ label: 'Pajak kendaraan', day: null, choices: [] }),
      await order('open'),
      await order('done', { ref: await digest('order-2') }),
      await ticket(),
      await ticket({ ...visit, ref: await digest('visit'), startsAt: null }),
      await ticket({ ref: await digest('far'), day: dayFromNow(8), startsAt: null }),
    ],
  })
  await db.run('reset role')
  await db.run('set local role service_role')
  const facts = await db.value<Record<string, unknown[]>>('select mail_facts()')
  expect(facts).toMatchObject({
    bills: [{ name: 'Internet Contoh', amount: 250_000, day: dayFromNow(2) }],
    parcels: { underway: 1, cash: 85_000, arrivedToday: 1 },
    questions: 1,
  })
  expect(facts.visits).toMatchObject([
    { kind: 'trip', place: 'Stasiun A' },
    { kind: 'appointment', title: 'Janji dokter', place: null, startsAt: null },
  ])
})

test('a food order is kept once', async () => {
  const food = {
    shop: 'Warung Contoh',
    dishes: ['Nasi contoh', 'Es contoh'],
    total: 60_500,
  }
  await db.run('reset role')
  await db.run(`create table if not exists food_orders (
    shop text, dishes text[], total bigint, ordered_at timestamptz)`)
  await db.run('grant select on food_orders to authenticated')
  await deliver({ food })
  await deliver({ food })
  expect(await db.value('select jsonb_agg(dishes) from food_orders')).toEqual([
    food.dishes,
  ])
})

test('a food order without its table does not stop the mail', async () => {
  await db.run('reset role')
  await db.run('drop table if exists food_orders')
  await deliver({ items: [bill()], food: { shop: 'Warung', dishes: ['Nasi'], total: 1 } })
  expect(await items()).toHaveLength(1)
})

test('only the right key can add, and it can add nothing else', async () => {
  await expect(deliver({ items: [bill()] }, 'wrong')).rejects.toThrow('not_allowed')
})

test('a broken mail is refused whole', async () => {
  await expect(deliver({ items: Array.from({ length: 21 }, bill) })).rejects.toThrow(
    'mail_wrong',
  )
})

test('a mail from months ago is left out', async () => {
  const told_at = new Date(Date.now() - 90 * 86_400_000).toISOString()
  await deliver({ told_at, items: [bill()] })
  expect(await items()).toEqual([])
})

test('strangers see nothing, and nobody can write an item by hand', async () => {
  await deliver({ items: [bill()] })
  await db.as(STRANGER)
  expect(await items()).toEqual([])
  await db.run('savepoint before')
  await expect(db.run("update mail_items set label = 'x'")).rejects.toThrow('permission')
  await db.run('rollback to before')
  await expect(db.value('select mail_facts()')).rejects.toThrow('permission denied')
})
