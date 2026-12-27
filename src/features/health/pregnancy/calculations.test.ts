import { expect, test } from 'vitest'
import { computeCycle, computePregnancy } from './calculations'

const today = '2026-03-10'

test('finds the cycle day and the next dates', () => {
  expect(computeCycle('2026-03-01', 28, today)).toEqual({
    day: 10,
    nextPeriod: '2026-03-29',
    daysUntilNextPeriod: 19,
    ovulation: '2026-03-15',
    fertileFrom: '2026-03-10',
    fertileTo: '2026-03-16',
  })
})

test('moves on to the current cycle when the last date is old', () => {
  expect(computeCycle('2026-01-01', 30, today)).toMatchObject({
    day: 9,
    nextPeriod: '2026-04-01',
  })
})

test('counts the weeks and the due date 280 days after the start', () => {
  expect(computePregnancy('2025-12-01', today)).toMatchObject({
    weeks: 14,
    days: 1,
    dueDate: '2026-09-07',
    daysUntilDue: 181,
    trimester: 2,
  })
})

test.each([
  ['2025-12-10', 1],
  ['2025-12-09', 2],
  ['2025-09-02', 3],
])('a pregnancy that started on %s is in trimester %i', (start, trimester) => {
  expect(computePregnancy(start, today).trimester).toBe(trimester)
})
