import { expect, test } from 'vitest'
import {
  addDays,
  addMonths,
  daysBetween,
  monthDays,
  nextYearly,
  startOfWeek,
  toDateKey,
  toIso,
  weekdayColumn,
} from './local-date'

test('uses the date on the clock at home, not in London', () => {
  expect(toDateKey(new Date('2026-03-10T01:00:00+07:00'))).toBe('2026-03-10')
  expect(toDateKey(new Date('2026-03-10T23:30:00+07:00'))).toBe('2026-03-10')
})

test('moves forward and back by whole days', () => {
  expect(addDays('2026-03-10', 1)).toBe('2026-03-11')
  expect(addDays('2026-03-10', -1)).toBe('2026-03-09')
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
})

test.each([
  ['2026-03-09', '2026-03-09'],
  ['2026-03-11', '2026-03-09'],
  ['2026-03-15', '2026-03-09'],
])('starts the week of %s on Monday %s', (date, monday) => {
  expect(startOfWeek(date)).toBe(monday)
})

test('moves between months across the year', () => {
  expect(addMonths('2026-12', 1)).toBe('2027-01')
  expect(addMonths('2026-03', -3)).toBe('2025-12')
})

test('lists the days of a month and puts Monday first', () => {
  expect(monthDays('2028-02')).toHaveLength(29)
  expect(weekdayColumn('2026-03-09')).toBe(1)
  expect(weekdayColumn('2026-03-15')).toBe(7)
})

test('counts the days until a date', () => {
  expect(daysBetween('2026-12-27', '2027-01-01')).toBe(5)
})

test('keeps the hour of the phone when it is sent', () => {
  expect(toIso('2026-03-10', '06:30')).toBe('2026-03-09T23:30:00.000Z')
})

test.each([
  ['2020-03-10', '2026-03-10', '2026-03-10'],
  ['2020-03-09', '2026-03-10', '2027-03-09'],
  ['2020-02-29', '2026-01-01', '2026-03-01'],
])('a yearly date from %s comes back after %s on %s', (start, today, next) => {
  expect(nextYearly(toIso(start, '08:00'), today)).toBe(next)
})
