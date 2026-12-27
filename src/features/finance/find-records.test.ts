import { expect, test } from 'vitest'
import type { Transaction, Transfer } from './account-balance'
import { findRecords, NO_FILTERS, type RecordFilters } from './find-records'

const transaction = (id: string, patch: Partial<Transaction>): Transaction => ({
  id,
  account_id: 'bank',
  amount: 10_000,
  category: 'Belanja',
  description: null,
  type: 'pengeluaran',
  recorded_by: 'first',
  transaction_date: '2026-12-10',
  created_at: '2026-12-10T08:00:00+07:00',
  ...patch,
})

const transfer = {
  id: 'top-up',
  from_account_id: 'bank',
  to_account_id: 'wallet',
  amount: 200_000,
  description: null,
  transfer_date: '2026-12-11',
  created_at: '2026-12-11T08:00:00+07:00',
} as Transfer

const records = [
  transaction('salary', {
    type: 'pemasukan',
    category: 'Gaji',
    amount: 5_000_000,
    transaction_date: '2026-11-25',
  }),
  transaction('market', { description: 'Pasar Segar', amount: 412_000 }),
  transfer,
  transaction('fuel', {
    category: 'Bensin',
    account_id: 'wallet',
    transaction_date: '2026-12-12',
  }),
]

const names: Record<string, string> = { bank: 'Rekening', wallet: 'Dompet' }

const find = (filters: Partial<RecordFilters>) =>
  findRecords(
    records,
    { ...NO_FILTERS, ...filters },
    (id) => names[id ?? ''],
    'Pindah uang',
  ).map(({ id }) => id)

test('shows everything, newest first', () => {
  expect(find({})).toEqual(['fuel', 'top-up', 'market', 'salary'])
})

test.each([
  ['pasar', ['market']],
  ['  BENSIN ', ['fuel']],
  ['dompet', ['fuel', 'top-up']],
  ['412.000', ['market']],
  ['412000', ['market']],
  ['belanja segar', ['market']],
  ['pindah', ['top-up']],
  ['tidak ada', []],
])('finds %s in the category, note, account or amount', (search, found) => {
  expect(find({ search })).toEqual(found)
})

test('filters by kind, account, category and month together', () => {
  expect(find({ kind: 'pengeluaran' })).toEqual(['fuel', 'market'])
  expect(find({ kind: 'transfer' })).toEqual(['top-up'])
  expect(find({ accountId: 'wallet' })).toEqual(['fuel', 'top-up'])
  expect(find({ category: 'belanja' })).toEqual(['market'])
  expect(find({ month: '2026-11' })).toEqual(['salary'])
  expect(find({ month: '2026-12', kind: 'pengeluaran', accountId: 'bank' })).toEqual([
    'market',
  ])
})

test('sorts by age or by amount', () => {
  expect(find({ sort: 'oldest' })).toEqual(['salary', 'market', 'top-up', 'fuel'])
  expect(find({ sort: 'largest' })).toEqual(['salary', 'market', 'top-up', 'fuel'])
  expect(find({ sort: 'smallest' })).toEqual(['fuel', 'top-up', 'market', 'salary'])
})
