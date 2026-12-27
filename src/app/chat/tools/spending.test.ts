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
  const { total, categories, to, periodsBefore } = compareSpending(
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
  expect(periodsBefore).toBe(2)
  expect(total).toMatchObject({ spent: 100_000, usual: 30_000 })
  expect(categories.map(({ name }) => name)).toEqual(['Makan', 'Jajan'])
  expect(categories[1]).toMatchObject({ spent: 10_000, usual: 0 })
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
  expect(total).toMatchObject({ spent: 50_000, usual: 90_000 })
})

test('young records give no usual amount', () => {
  const { total } = compareSpending([pay('2027-01-12', 90_000)], week, TODAY)
  expect(total).toMatchObject({ spent: 90_000, usual: null })
})
