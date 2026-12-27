import { expect, test } from 'vitest'
import { readAmount } from './amount'

test.each([
  ['100 ribu', 100_000],
  ['45rb', 45_000],
  ['12,5rb', 12_500],
  ['1.5 jt', 1_500_000],
  ['2,75 juta', 2_750_000],
  ['Rp100.000', 100_000],
  ['rp 1.250.000', 1_250_000],
  ['25000', 25_000],
])('reads %s', (text, amount) => {
  expect(readAmount(text)).toBe(amount)
})

test.each(['100', '1.250 jt', '10.000 ribu', '1.00.000', '0 ribu', '-5000', 'ceban'])(
  'does not guess what %s means',
  (text) => {
    expect(readAmount(text)).toBeNull()
  },
)
