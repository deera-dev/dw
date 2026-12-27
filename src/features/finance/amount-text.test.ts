import { expect, test } from 'vitest'
import { toAmount, toAmountText } from './amount-text'

test('groups the digits while an amount is typed', () => {
  expect(toAmountText('2500000')).toBe('2.500.000')
  expect(toAmountText('-50000')).toBe('-50.000')
  expect(toAmountText('abc')).toBe('')
})

test('reads the typed amount back as a number', () => {
  expect(toAmount('2.500.000')).toBe(2_500_000)
  expect(toAmount('-50.000')).toBe(-50_000)
  expect(toAmount('')).toBe(0)
})
