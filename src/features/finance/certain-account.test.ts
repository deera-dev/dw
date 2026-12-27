import { expect, test } from 'vitest'
import type { Transaction } from './account-balance'
import { certainAccountId } from './certain-account'

const paid = (patch: Partial<Transaction>): Transaction => ({
  id: 'one',
  account_id: 'bank',
  amount: 80_000,
  category: 'Bensin',
  description: null,
  type: 'pengeluaran',
  recorded_by: 'first',
  transaction_date: '2026-12-20',
  created_at: '2026-12-20T08:00:00+07:00',
  ...patch,
})

const payment = { type: 'pengeluaran', amount: 50_000, date: '2026-12-27' }
const both = ['bank', 'cash']
const find = (transactions: Transaction[], category = 'Bensin') =>
  certainAccountId(transactions, both, payment, category)

test('the only account there is needs no question', () => {
  expect(certainAccountId([], ['cash'], payment, '')).toBe('cash')
})

test('an account that is always used for this is taken', () => {
  expect(find([paid({}), paid({}), paid({}), paid({ account_id: 'cash' })])).toBe('bank')
  expect(find([paid({}), paid({ account_id: 'cash' })])).toBeNull()
  expect(find([paid({})], 'Makan')).toBeNull()
  expect(find([paid({ account_id: 'closed' })])).toBeNull()
})

test('the bank mail of the same payment says which account it was', () => {
  const mail = paid({
    account_id: 'cash',
    amount: 50_000,
    transaction_date: '2026-12-27',
    category: 'Belum dipilih',
  })
  expect(find([mail, paid({}), paid({})])).toBe('cash')
  expect(find([mail, { ...mail, account_id: 'bank' }], 'Makan')).toBeNull()
})
