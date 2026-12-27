import { expect, test } from 'vitest'
import { estimateList, priceOf } from './estimate'

const price = (title: string, amount: number, bought_on = '2026-12-10') => ({
  title,
  price: amount,
  bought_on,
})

const prices = [
  price('Telur ayam', 28_000),
  price('Beras 5 kg', 75_000),
  price('Kecap manis', 14_000, '2026-12-01'),
  price('Kecap asin', 9_000),
]

test.each([
  ['beras 5 kg ', 75_000],
  ['Telur satu papan', 28_000],
  ['Beras', 75_000],
  ['Kecap', 9_000],
  ['Kecap manis botol', 14_000],
  ['Garam', null],
  ['2 kg', null],
])('%s', (title, amount) => {
  expect(priceOf(title, prices)).toBe(amount)
})

test('adds only what has a price', () => {
  expect(estimateList(['Telur', 'Garam', 'Beras'], prices)).toEqual({
    total: 103_000,
    priced: 2,
  })
})
