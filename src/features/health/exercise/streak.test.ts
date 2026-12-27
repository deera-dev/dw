import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { computeStreakDays } from './streak'

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-03-10T06:00:00+07:00') })
})

afterEach(() => {
  vi.useRealTimers()
})

test('is zero with no records', () => {
  expect(computeStreakDays([])).toBe(0)
})

test('counts days in a row up to today, once per day', () => {
  expect(
    computeStreakDays([
      '2026-03-10T05:00:00+07:00',
      '2026-03-09T20:00:00+07:00',
      '2026-03-09T07:00:00+07:00',
      '2026-03-08T01:00:00+07:00',
      '2026-03-06T07:00:00+07:00',
    ]),
  ).toBe(3)
})

test('keeps the streak while today has no record yet', () => {
  expect(
    computeStreakDays(['2026-03-09T07:00:00+07:00', '2026-03-08T07:00:00+07:00']),
  ).toBe(2)
})

test('ends the streak after a full day without a record', () => {
  expect(computeStreakDays(['2026-03-08T07:00:00+07:00'])).toBe(0)
})
