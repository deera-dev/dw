import { expect, test } from 'vitest'
import type { Transaction } from '@/features/finance/account-balance'
import { compareSpending } from './spending'

const pay = (day: string, amount: number, category = 'Makan'): Transaction => ({
  id: `${day}-${category}`,
  account_id: 'bank',
  amount,
  category,
  description: null,
  type: 'pengeluaran',
  recorded_by: 'first',
  transaction_date: day,
  created_at: `${day}T08:00:00+07:00`,
})

const TODAY = '2027-01-13'
const week = { from: '2027-01-11', to: '2027-01-17' }

test('a week so far is compared with the same days of the weeks before', () => {
  const { total, categories, to, comparedWith } = compareSpending(
    [
      pay('2027-01-12', 90_000),
      pay('2027-01-13', 10_000, 'Jajan'),
      pay('2027-01-05', 40_000),
      pay('2027-01-08', 500_000),
      pay('2026-12-28', 20_000),
    ],
    week,
    TODAY,
  )
  expect(to).toBe(TODAY)
  expect(comparedWith).toMatch(/^2 /)
  expect(total).toEqual({
    spent: 'Rp100.000',
    usual: 'Rp30.000',
    difference: 'lebih Rp70.000',
  })
  expect(categories.map(({ category }) => category)).toEqual(['Makan', 'Jajan'])
  expect(categories[1]).toMatchObject({ usual: 'Rp0', difference: 'lebih Rp10.000' })
})

test('a month is compared with the same days of the months before', () => {
  const { total } = compareSpending(
    [
      pay('2027-01-02', 50_000),
      pay('2026-12-13', 80_000),
      pay('2026-12-14', 900_000),
      pay('2026-12-01', 10_000),
    ],
    { from: '2027-01-01', to: '2027-01-31' },
    TODAY,
  )
  expect(total).toMatchObject({ usual: 'Rp90.000', difference: 'kurang Rp40.000' })
})

test('young records give no usual amount', () => {
  const { total } = compareSpending([pay('2027-01-12', 90_000)], week, TODAY)
  expect(total).toEqual({ spent: 'Rp90.000' })
})
