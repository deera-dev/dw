import { describe, expect, test } from 'vitest'
import { STRANGER } from './database'
import { send } from './money-entry-steps'
import { addPocket, allocate, db, record, start } from './money-plan-steps'
import { advise, openHousehold, pockets, settle, TODAY } from './purchase-steps'

openHousehold()

describe('with three months of records', () => {
  test('says yes when the price fits what is left', async () => {
    await settle()
    expect(await advise(45_000, 'Jajan')).toMatchObject({
      verdict: 'yes',
      room: 230_000,
      readyOn: null,
      sources: [],
    })
  })

  test('says wait until the pocket is filled again', async () => {
    await settle()
    expect(await advise(480_000, 'jajan ')).toMatchObject({
      verdict: 'wait',
      room: 230_000,
      readyOn: '2027-02-01',
      leftAfterReady: 520_000,
    })
  })

  test('keeps what the rest of the pocket still needs', async () => {
    await settle()
    expect(await advise(250_000, 'Makan di luar')).toMatchObject({
      verdict: 'wait',
      left: 1_370_000,
      held: [{ category: 'Belanja', amount: 1_250_000 }],
      room: 120_000,
      readyOn: '2027-02-01',
      leftAfterReady: 300_000,
    })
    expect(await advise(120_000, 'Makan di luar')).toMatchObject({ verdict: 'yes' })
    expect(await advise(300_000, 'Belanja')).toMatchObject({
      verdict: 'yes',
      room: 1_070_000,
    })
  })

  test('says no when three months are not enough, with the day it can be saved', async () => {
    await settle()
    expect(await advise(5_000_000, 'Perabot')).toMatchObject({
      verdict: 'no',
      room: 300_000,
      savedOn: '2027-06-01',
    })
  })

  test('money outside the pockets first covers what is overspent', async () => {
    await settle()
    await record('2027-01-09', 'Rumah', 345_000)
    expect(await advise(100_000, 'Perabot')).toMatchObject({
      left: 300_000,
      room: 255_000,
    })
  })

  test('only offers sources that can cover it', async () => {
    await settle()
    const { sources } = await advise(480_000, 'Jajan')
    expect(sources).toMatchObject([
      { pocketId: null, left: 50_000 },
      { name: 'Rumah', left: 50_000 },
      { name: 'Liburan', left: 2_475_000, reachesOn: '2027-04-01' },
    ])
    const large = await advise(5_000_000, 'Perabot')
    expect(large.sources).toEqual([])
  })
})

describe('agreement', () => {
  test('is needed above the limit, except for the exempt categories', async () => {
    await settle()
    expect((await advise(500_000, 'Jajan')).needsAgreement).toBe(false)
    expect((await advise(500_001, 'Jajan')).needsAgreement).toBe(true)
    expect((await advise(900_000, 'belanja')).needsAgreement).toBe(false)
    expect((await advise(900_000, 'Sewa')).needsAgreement).toBe(false)
  })

  test('can be switched off', async () => {
    await settle()
    await db.run('update assistant_settings set agreement_above = null')
    expect((await advise(3_000_000, 'Jajan')).needsAgreement).toBe(false)
  })
})

describe('does not judge', () => {
  test('without a plan', async () => {
    expect(await advise(10_000, 'Jajan')).toMatchObject({
      verdict: 'unknown',
      reason: 'plan',
    })
  })

  test('with less than a month of records', async () => {
    await settle({ months: [] })
    expect(await advise(10_000, 'Jajan')).toMatchObject({
      verdict: 'unknown',
      reason: 'records',
      recordDays: 13,
      left: 230_000,
    })
  })

  test('before the money of this month is divided', async () => {
    await settle()
    expect(await advise(10_000, 'Jajan', '2027-02-02')).toMatchObject({
      verdict: 'unknown',
      reason: 'allocation',
    })
  })

  test('while many records still have to be checked', async () => {
    await settle()
    for (const amount of [1_000, 2_000, 3_000, 4_000, 5_000]) {
      await send({ amount, account_id: null })
    }
    expect(await advise(10_000, 'Jajan')).toMatchObject({
      verdict: 'unknown',
      reason: 'review',
    })
  })
})

test('one odd month does not change what is usual', async () => {
  await settle()
  await record('2026-12-22', 'Belanja', 6_000_000)
  expect((await advise(10_000, 'Makan di luar')).room).toBe(120_000)
})

test('what was bought today is not reserved a second time', async () => {
  await settle()
  await record(TODAY, 'Belanja', 200_000)
  expect((await advise(10_000, 'Makan di luar')).room).toBe(120_000)
})

test('a pocket that carries its leftover grows until the price fits', async () => {
  await settle()
  const hobby = await addPocket('Hobi', { leftover: 'carry' })
  await allocate('2027-01-01', { [hobby]: 100_000 })
  expect(await advise(250_000, 'Hobi')).toMatchObject({
    verdict: 'wait',
    readyOn: '2027-03-01',
    leftAfterReady: 50_000,
  })
})

test('follows a month that starts on payday', async () => {
  await settle({ months: ['2026-10', '2026-11', '2026-12'] })
  await db.run('update budget_settings set month_start_day = 10')
  expect((await advise(2_000_000, 'Jajan', '2027-01-14')).readyOn).not.toBe('2027-02-01')
})

test('someone outside the household gets no numbers', async () => {
  await settle()
  await db.as(STRANGER)
  expect(await advise(10_000, 'Jajan')).toEqual({
    verdict: 'unknown',
    reason: 'plan',
    price: 10_000,
  })
  expect(await db.value('select count(*)::int from purchases')).toBe(0)
  expect(await db.value('select count(*)::int from assistant_settings')).toBe(0)
  expect(pockets.food).toBeTruthy()
})

test('a price is needed', async () => {
  await start()
  await expect(advise(0, 'Jajan')).rejects.toThrow('amount_missing')
})
