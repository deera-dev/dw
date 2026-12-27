import { expect, test } from 'vitest'
import { groupByDay } from '@/shared/group-by-day'
import type { Transaction } from './account-balance'
import {
  dateOf,
  frequentCategories,
  spentThisMonthBy,
  usualAccountId,
} from './transaction-list'

function transaction(patch: Partial<Transaction>): Transaction {
  return {
    id: 'transaction',
    account_id: 'bank',
    amount: 10_000,
    category: 'Makan',
    description: null,
    type: 'pengeluaran',
    recorded_by: 'first',
    transaction_date: '2026-03-10',
    created_at: '2026-03-10T00:00:00+07:00',
    ...patch,
  }
}

const transactions = [
  transaction({ id: '1', recorded_by: 'second', account_id: 'cash' }),
  transaction({ id: '2', amount: 25_000 }),
  transaction({ id: '3', transaction_date: '2026-03-01', category: 'Bensin' }),
  transaction({ id: '4', transaction_date: '2026-02-28' }),
  transaction({ id: '5', type: 'pemasukan', category: 'Gaji', amount: 900_000 }),
]

test('puts transactions of one day together, newest day first', () => {
  expect(
    groupByDay(transactions.slice(0, 4), dateOf).map(({ date, items }) => [
      date,
      items.length,
    ]),
  ).toEqual([
    ['2026-03-10', 2],
    ['2026-03-01', 1],
    ['2026-02-28', 1],
  ])
})

test('counts what one person spent this month', () => {
  const now = new Date('2026-03-01T01:00:00+07:00')
  expect(spentThisMonthBy(transactions, 'first', now)).toBe(35_000)
  expect(spentThisMonthBy(transactions, 'second', now)).toBe(10_000)
})

test('offers the categories used most for that kind', () => {
  expect(frequentCategories(transactions, 'pengeluaran', 1)).toEqual(['Makan'])
  expect(frequentCategories(transactions, 'pemasukan', 6)).toEqual(['Gaji'])
})

test('starts with the account this person used last', () => {
  expect(usualAccountId(transactions, ['bank', 'cash'], 'second')).toBe('cash')
  expect(usualAccountId(transactions, ['bank', 'cash'], 'first')).toBe('bank')
  expect(usualAccountId(transactions, ['other'], 'first')).toBe('other')
  expect(usualAccountId([], [], 'first')).toBeNull()
})
