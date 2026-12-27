import { expect, test } from 'vitest'
import { isBetween, readDecimal } from './read-number'

test.each([
  ['68,5', 68.5],
  [' 70.25 ', 70.25],
  ['', null],
  ['berat', null],
])('reads %j as %s', (text, value) => {
  expect(readDecimal(text)).toBe(value)
})

test('checks the limits and refuses an empty value', () => {
  expect(isBetween(70, 20, 300)).toBe(true)
  expect(isBetween(7, 20, 300)).toBe(false)
  expect(isBetween(null, 20, 300)).toBe(false)
})
