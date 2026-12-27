import { expect, test } from 'vitest'
import { distanceMeters, formatDurationShort } from './geo'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

test('measures the distance between two points', () => {
  expect(distanceMeters(0, 0, 0, 0)).toBe(0)
  expect(distanceMeters(0, 0, 0, 1)).toBeCloseTo(111_195, 0)
})

test.each([
  [30_000, 'sebentar'],
  [5 * MINUTE, '5 menit'],
  [2 * HOUR, '2 jam'],
  [2 * HOUR + 10 * MINUTE, '2 jam 10 menit'],
  [27 * HOUR, '1 hari 3 jam'],
  [48 * HOUR, '2 hari'],
])('writes %s ms as %s', (duration, text) => {
  expect(formatDurationShort(duration)).toBe(text)
})
