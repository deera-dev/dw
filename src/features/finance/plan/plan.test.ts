import { describe, expect, test } from 'vitest'
import { belongsTo, groupPockets, isPaid, perDay, readPlan, undivided } from './plan'
import { samplePlan, samplePocket } from './sample-plan'

const spent = (category: string, person: string, type = 'pengeluaran') => ({
  category,
  recorded_by: person,
  type,
})

test('reads what the database answers, or nothing before the setup', () => {
  expect(readPlan(null)).toBeNull()
  expect(readPlan(samplePlan())?.pockets).toHaveLength(4)
  expect(() => readPlan({ month: 1 })).toThrow()
})

test('a bill is paid once it was spent on, also when it cost less than its share', () => {
  const bill = samplePocket('Listrik', { kind: 'bill', allocated: 400_000 })
  expect(isPaid(bill)).toBe(false)
  expect(isPaid({ ...bill, spent: 350_000 })).toBe(true)
  expect(isPaid({ ...bill, kind: 'spending', spent: 350_000 })).toBe(false)
})

test('unpaid bills come first, the nearest due date on top', () => {
  const bill = (name: string, dueOn: string, paid: number) =>
    samplePocket(name, { kind: 'bill', allocated: 100, spent: paid, dueOn })
  const [group] = groupPockets([
    bill('Sewa', '2026-12-05', 100),
    bill('Internet', '2026-12-28', 0),
    bill('Air', '2026-12-20', 0),
  ])
  expect(group?.kind).toBe('bill')
  expect(group?.pockets.map(({ name }) => name)).toEqual(['Air', 'Internet', 'Sewa'])
})

describe('the share per day', () => {
  test('counts today and rounds down', () => {
    expect(perDay(490_000, '2026-12-27', '2026-12-31')).toBe(98_000)
    expect(perDay(100, '2026-12-29', '2026-12-31')).toBe(33)
  })

  test('is left out when nothing is left or the month is over', () => {
    expect(perDay(0, '2026-12-27', '2026-12-31')).toBeNull()
    expect(perDay(100, '2027-01-01', '2026-12-31')).toBeNull()
  })
})

test('shows what is left to divide while the amounts are typed', () => {
  const plan = samplePlan()
  const before = plan.pockets.reduce((sum, { allocated }) => sum + allocated, 0)
  expect(undivided(plan, { food: before })).toBe(plan.unassigned)
  expect(undivided(plan, {})).toBe(plan.unassigned + before)
})

test('a transaction belongs to the pocket of its person before the shared one', () => {
  const own = samplePocket('Jajan Wulan', { ownerId: 'second', categories: ['Jajan'] })
  const shared = samplePocket('Jajan', { categories: ['jajan'] })
  const pockets = [own, shared]
  expect(belongsTo(spent('Jajan ', 'second'), own, pockets)).toBe(true)
  expect(belongsTo(spent('Jajan', 'second'), shared, pockets)).toBe(false)
  expect(belongsTo(spent('Jajan', 'first'), own, pockets)).toBe(false)
  expect(belongsTo(spent('Jajan', 'first'), shared, pockets)).toBe(true)
  expect(belongsTo(spent('Jajan', 'first', 'pemasukan'), shared, pockets)).toBe(false)
})
