import { expect, test } from 'vitest'
import type { Transaction } from './account-balance'
import { usualCategory } from './usual-category'

function transaction(category: string, description: string | null, type = 'pengeluaran') {
  return { category, description, type } as Transaction
}

const known = [
  transaction('Kendaraan', 'Bensin'),
  transaction('Makan', 'Bensin'),
  transaction('Pulsa', null),
  transaction('Gaji', null, 'pemasukan'),
]

test('takes the category that the same thing had last time', () => {
  expect(usualCategory(known, 'pengeluaran', 'bensin')).toBe('Kendaraan')
})

test('knows a category by its own name', () => {
  expect(usualCategory(known, 'pengeluaran', 'pulsa wulan')).toBe('Pulsa')
  expect(usualCategory(known, 'pemasukan', 'gaji')).toBe('Gaji')
})

test('leaves the category open when nothing matches', () => {
  expect(usualCategory(known, 'pengeluaran', 'parkir')).toBeNull()
  expect(usualCategory(known, 'pengeluaran', 'gaji')).toBeNull()
})
