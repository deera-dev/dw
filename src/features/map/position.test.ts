import { expect, test } from 'vitest'
import { isWorthSending } from './position'

const previous = { latitude: -6.2, longitude: 106.8, at: 0 }

test.each([
  ['the first position', null, { ...previous, at: 1 }, true],
  [
    'a small move right away',
    previous,
    { ...previous, latitude: -6.2001, at: 5_000 },
    false,
  ],
  ['a real move', previous, { ...previous, latitude: -6.201, at: 5_000 }, true],
  ['a long silence', previous, { ...previous, at: 90_000 }, true],
])('%s', (_name, before, next, expected) => {
  expect(isWorthSending(before, next)).toBe(expected)
})
