import { describe, expect, test } from 'vitest'
import {
  addPocket,
  allocate,
  db,
  openTestDatabase,
  type Plan,
  plan,
  pocketIn,
  record,
  start,
} from './money-plan-steps'

openTestDatabase()

describe('a month that starts on payday', () => {
  test('runs from the 25th to the 24th and takes the name of the later month', async () => {
    await start({ day: 25, firstMonth: '2026-12-01' })
    await record('2026-11-24', 'Gaji', 1)
    await record('2026-11-25', 'Gaji', 10)
    await record('2026-12-24', 'Gaji', 100)
    await record('2026-12-25', 'Gaji', 1_000)
    expect(await plan('2026-12-01')).toMatchObject({
      startsOn: '2026-11-25',
      endsOn: '2026-12-24',
      income: 110,
      unassigned: 110,
    })
    expect(await plan('2027-01-01')).toMatchObject({ month: '2027-01', income: 1_000 })
  })

  test('picks the current month from today', async () => {
    await start({ day: 25, firstMonth: '2026-12-01' })
    const month = (today: string) =>
      db.value<Plan>('select money_plan(null, $1)', [today]).then((found) => found.month)
    expect(await month('2026-12-24')).toBe('2026-12')
    expect(await month('2026-12-27')).toBe('2027-01')
  })
})

test('the setup starts from the money there is now, whatever was recorded before', async () => {
  await record('2026-12-03', 'Gaji', 900_000)
  await record('2026-12-10', 'Makan', 250_000)
  await db.run('select save_budget_settings(1, 2000000, $1)', ['2026-12-27'])
  expect(await plan('2026-12-01')).toMatchObject({
    firstMonth: '2026-12',
    unassigned: 2_000_000,
  })
  const food = await addPocket('Makan')
  await allocate('2026-12-01', { [food]: 300_000 })
  const december = await plan('2026-12-01')
  expect(pocketIn(december, 'Makan')?.available).toBe(50_000)
  expect(december.unassigned).toBe(1_950_000)
})

test('the settings can be changed later without moving the first month', async () => {
  await db.run('select save_budget_settings(1, 100000, $1)', ['2026-11-10'])
  await db.run('select save_budget_settings(25, 70000, $1)', ['2026-12-27'])
  expect(await plan('2027-01-01')).toMatchObject({
    firstMonth: '2026-11',
    monthStartDay: 25,
    unassigned: 70_000,
  })
})

test('a bill due on the 31st is due on the last day of a shorter month', async () => {
  await start()
  await addPocket('Internet', { kind: 'bill', dueDay: 31 })
  expect(pocketIn(await plan('2026-11-01'), 'Internet')?.dueOn).toBe('2026-11-30')
  expect(pocketIn(await plan('2026-12-01'), 'Internet')?.dueOn).toBe('2026-12-31')
})
