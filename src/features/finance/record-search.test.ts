import { expect, test } from 'vitest'
import { matchesText } from '@/shared/match-text'
import type { Account, Transaction, Transfer } from './account-balance'
import { recordSearch } from './record-search'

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

const accounts = [
  { id: 'bank', name: 'Rekening' },
  { id: 'wallet', name: 'Dompet' },
] as Account[]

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

const { textOf, sorts, filters } = recordSearch(records, accounts)

test.each([
  ['pasar', ['market']],
  ['BENSIN', ['fuel']],
  ['dompet', ['top-up', 'fuel']],
  ['412.000', ['market']],
  ['412000', ['market']],
  ['belanja segar', ['market']],
  ['pindah', ['top-up']],
])('finds %s in the category, note, account or amount', (search, found) => {
  expect(
    records.filter((record) => matchesText(textOf(record), search)).map(({ id }) => id),
  ).toEqual(found)
})

test.each([
  ['kind', 'pengeluaran', ['market', 'fuel']],
  ['kind', 'transfer', ['top-up']],
  ['account', 'wallet', ['top-up', 'fuel']],
  ['category', 'Belanja', ['market']],
  ['month', '2026-11', ['salary']],
])('filters by %s %s', (id, value, found) => {
  const filter = filters.find((own) => own.id === id)
  expect(
    records.filter((record) => filter?.test(record, value)).map((record) => record.id),
  ).toEqual(found)
})

test.each([
  ['newest', ['fuel', 'top-up', 'market', 'salary']],
  ['oldest', ['salary', 'market', 'top-up', 'fuel']],
  ['largest', ['salary', 'market', 'top-up', 'fuel']],
  ['smallest', ['fuel', 'top-up', 'market', 'salary']],
])('sorts by %s', (value, order) => {
  const sort = sorts.find((own) => own.value === value)
  expect(records.toSorted(sort?.compare).map(({ id }) => id)).toEqual(order)
})

test('offers the newest month and the most used category first', () => {
  const options = (id: string) =>
    filters.find((own) => own.id === id)?.options.map(({ label }) => label)
  expect(options('month')).toEqual(['Desember 2026', 'November 2026'])
  const more = recordSearch([...records, transaction('more', {})], accounts)
  expect(more.filters.find(({ id }) => id === 'category')?.options[0]?.label).toBe(
    'Belanja',
  )
})
