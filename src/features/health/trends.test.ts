import { expect, test } from 'vitest'
import {
  averagePressure,
  smokedSince,
  smokingCost,
  weightChange,
  weightGoal,
} from './trends'

test.each([
  [[70, 70.8, 71], -1],
  [[70.2, 70], 0],
  [[70], null],
  [[], null],
])('compares the latest weights %j', (weights, change) => {
  expect(weightChange(weights)).toBe(change)
})

test('counts the weeks to a healthy weight at half a kilo a week', () => {
  expect(weightGoal(70, 170)).toEqual({ min: 53.5, max: 66.2, change: -3.8, weeks: 8 })
  expect(weightGoal(50, 170)).toMatchObject({ change: 3.5, weeks: 7 })
  expect(weightGoal(60, 170)).toMatchObject({ change: 0, weeks: 0 })
})

test('averages the last three readings', () => {
  const reading = (systolic: number, diastolic: number) => ({ systolic, diastolic })
  expect(
    averagePressure([
      reading(120, 80),
      reading(118, 78),
      reading(122, 79),
      reading(180, 110),
    ]),
  ).toEqual({ systolic: 120, diastolic: 79, count: 3 })
  expect(averagePressure([reading(120, 80)])).toBeNull()
})

test('counts cigarettes and what they cost', () => {
  const since = new Date('2026-03-10T00:00:00+07:00')
  const logs = [
    { cigarette_count: 2, recorded_at: '2026-03-10T08:00:00+07:00' },
    { cigarette_count: 5, recorded_at: '2026-03-09T08:00:00+07:00' },
  ]
  expect(smokedSince(logs, since)).toBe(2)
  expect(smokingCost({ cigarette_pack_price: 36_000, cigarettes_per_pack: 12 }, 2)).toBe(
    6_000,
  )
  expect(smokingCost({ cigarette_pack_price: 36_000, cigarettes_per_pack: 0 }, 2)).toBe(0)
})
