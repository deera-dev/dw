import { expect, test } from 'vitest'
import { addDays, startOfWeek, toDateKey } from './local-date'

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
