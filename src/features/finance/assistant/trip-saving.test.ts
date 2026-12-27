import { expect, test } from 'vitest'
import { samplePlan, samplePocket } from '../plan/sample-plan'
import { monthStartsUntil, savingFor, tripPocket } from './trip-saving'

const pocket = samplePocket('Liburan', {
  kind: 'goal',
  categories: ['jalan-jalan '],
  carried: 500_000,
})
const plan = samplePlan({ pockets: [samplePocket('Jajan'), pocket] })
const TODAY = '2026-12-10'

test('finds the pocket that pays for trips', () => {
  expect(tripPocket(plan)?.name).toBe('Liburan')
  expect(tripPocket(samplePlan())).toBeUndefined()
})

test.each([
  ['2026-12-31', 0],
  ['2027-01-01', 1],
  ['2027-03-15', 3],
])('until %s the money is divided %i more times', (date, count) => {
  expect(monthStartsUntil(plan, date)).toBe(count)
})

test('counts from the day the month starts for them', () => {
  const later = samplePlan({ startsOn: '2026-11-25', endsOn: '2026-12-24' })
  expect(monthStartsUntil(later, '2027-02-24')).toBe(2)
  expect(monthStartsUntil(later, '2027-02-25')).toBe(3)
})

test('spreads what is missing over the months that are left', () => {
  expect(savingFor(plan, pocket, 2_000_000, '2027-03-15', TODAY)).toEqual({
    saved: 500_000,
    missing: 1_500_000,
    perMonth: 500_000,
  })
  expect(savingFor(plan, pocket, 2_000_000, null, TODAY).perMonth).toBeNull()
  expect(savingFor(plan, pocket, 400_000, '2027-03-15', TODAY).missing).toBe(0)
})
