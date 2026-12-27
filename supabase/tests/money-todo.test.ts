import { describe, expect, test } from 'vitest'
import { STRANGER, WULAN } from './database'
import { send } from './money-entry-steps'
import { db, record } from './money-plan-steps'
import {
  answerAsWulan,
  askFor,
  openHousehold,
  pockets,
  settle,
  todo,
} from './purchase-steps'

openHousehold()

const types = async (today?: string) => (await todo(today)).map(({ type }) => type)

test('there is nothing to do without a plan', async () => {
  expect(await todo()).toEqual([])
})

test('names the bill, the overspent pocket and what to hold back, in that order', async () => {
  await settle()
  await record('2027-01-09', 'Rumah', 345_000)
  expect(await todo()).toEqual([
    {
      type: 'bill',
      pocketId: pockets.internet,
      name: 'Internet',
      category: 'Internet',
      amount: 375_000,
      dueOn: '2027-01-15',
      hasMoney: true,
    },
    { type: 'over', pocketId: pockets.home, name: 'Rumah', amount: 45_000 },
    {
      type: 'hold',
      pocketId: pockets.food,
      name: 'Makan',
      amount: 180_000,
      endsOn: '2027-01-31',
      perDay: 76_111,
      category: 'Makan di luar',
      usualTimes: 5,
      allowedTimes: 2,
    },
  ])
})

describe('a bill', () => {
  test('shows from three days before and goes away once it is paid', async () => {
    await settle()
    expect(await types('2027-01-11')).not.toContain('bill')
    expect(await types('2027-01-12')).toContain('bill')
    await record('2027-01-14', 'Internet', 375_000)
    expect(await types()).not.toContain('bill')
  })

  test('that is a week late is no longer repeated', async () => {
    await settle()
    expect(await types('2027-01-22')).toContain('bill')
    expect(await types('2027-01-23')).not.toContain('bill')
  })
})

test('new money is divided first', async () => {
  await settle()
  await record('2027-02-01', 'Gaji', 10_000_000)
  expect(await todo('2027-02-01')).toEqual([{ type: 'divide', amount: 12_575_000 }])
})

test('a small shortage is not worth a warning', async () => {
  await settle()
  await db.run(
    "update transactions set amount = 260000 where category = 'Makan di luar' and transaction_date = '2027-01-06'",
  )
  expect(await types()).not.toContain('hold')
})

test('does not warn without a month of records', async () => {
  await settle({ months: [] })
  expect(await types()).toEqual(['bill'])
})

describe('a request', () => {
  test('is shown to the other one, and the answer to the one who asked', async () => {
    await settle()
    const id = await askFor('Kursi', 1_000_000, 'Perabot')
    expect(await types()).not.toContain('asking')
    await db.as(WULAN)
    expect(await todo()).toContainEqual({
      type: 'asking',
      purchaseId: id,
      name: 'Kursi',
      amount: 1_000_000,
      category: 'Perabot',
    })
    await answerAsWulan(id, true)
    expect(await types()).toContain('agreed')
    await db.as(WULAN)
    expect(await types()).not.toContain('agreed')
  })
})

test('something waited for comes back on its day', async () => {
  await settle()
  await db.run(
    "select wait_for_purchase('Sepatu', 480000, 'Jajan', '2027-02-01', 'Sepatu')",
  )
  expect(await types('2027-01-31')).not.toContain('ready')
  expect(await types('2027-02-01')).toContain('ready')
})

test('records that need checking come last', async () => {
  await settle()
  await send({ account_id: null })
  expect((await todo()).at(-1)).toEqual({ type: 'review', count: 1 })
})

test('someone outside the household sees nothing', async () => {
  await settle()
  await db.as(STRANGER)
  expect(await todo()).toEqual([])
})
