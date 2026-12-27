import { expect, test } from 'vitest'
import { waterProgress } from './hydration'

test('fills the panel with the glasses drunk and never past the top', () => {
  expect(waterProgress(5, 8, 12)).toEqual({ fill: 0.625, missing: 3, isLate: false })
  expect(waterProgress(9, 8, 12)).toEqual({ fill: 1, missing: 0, isLate: false })
  expect(waterProgress(2, 0, 12).fill).toBe(0)
})

test('points out a missed target from six in the evening', () => {
  expect(waterProgress(5, 8, 18).isLate).toBe(true)
  expect(waterProgress(8, 8, 20).isLate).toBe(false)
})
