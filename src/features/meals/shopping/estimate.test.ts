import { expect, test } from 'vitest'
import { estimateList, priceOf } from './estimate'

const price = (title: string, amount: number, bought_on = '2026-12-10') => ({
  title,
  unit: 'piece' as const,
  price: amount,
  total: amount,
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

test.each([
  ['Jeruk', 13_500],
  ['Jeruk 2 kg', 60_000],
  ['Jeruk 1,5 kilo', 45_000],
  ['Jeruk 500 gram', 15_000],
  ['jeruk setengah kg', 15_000],
])('weighed: %s', (title, amount) => {
  const oranges = { ...price('Jeruk', 30_000), unit: 'kg' as const, total: 13_500 }
  expect(priceOf(title, [oranges])).toBe(amount)
})

test('adds only what has a price', () => {
  expect(estimateList(['Telur', 'Garam', 'Beras'], prices)).toEqual({
    total: 103_000,
    priced: 2,
  })
})
