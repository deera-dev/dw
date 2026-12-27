import { expect, test } from 'vitest'
import { formatMl, glassesToMl, waterProgress } from './hydration'

test('counts a glass as 250 ml', () => {
  expect(glassesToMl(3)).toBe(750)
})

test.each([
  [750, '750 ml'],
  [1000, '1 L'],
  [1250, '1.3 L'],
])('writes %s ml as %s', (ml, text) => {
  expect(formatMl(ml)).toBe(text)
})

test('fills the panel with the glasses drunk and never past the top', () => {
  expect(waterProgress(5, 8, 12)).toEqual({ fill: 0.625, missing: 3, isLate: false })
  expect(waterProgress(9, 8, 12)).toEqual({ fill: 1, missing: 0, isLate: false })
  expect(waterProgress(2, 0, 12).fill).toBe(0)
})

test('points out a missed target from six in the evening', () => {
  expect(waterProgress(5, 8, 18).isLate).toBe(true)
  expect(waterProgress(8, 8, 20).isLate).toBe(false)
})
