import { expect, test } from 'vitest'
import type { MoneyNote } from '@/features/capture/entry'
import type { Transaction } from '@/features/finance/account-balance'
import { matchRecord } from './match-record'

const day = '2026-12-27'

const entry: MoneyNote = {
  kind: 'money',
  direction: 'out',
  amount: 48_500,
  label: 'Warung Contoh',
  accountName: null,
  date: day,
}

const mail: Transaction = {
  id: 'mail',
  account_id: 'bank',
  amount: 48_500,
  category: 'Belum dipilih',
  description: 'QRIS WARUNG',
  type: 'pengeluaran',
  recorded_by: 'first',
  transaction_date: day,
  created_at: `${day}T12:00:00+07:00`,
}

const match = (
  transactions: Transaction[],
  accountId: string | null,
  pictured: string[] = [],
) => matchRecord({ transactions, transfers: [] }, entry, accountId, new Set(pictured))

test('the bank mail of the same payment is joined without a question', () => {
  expect(match([mail], 'bank')).toEqual({ accountId: 'bank', twin: null })
  expect(match([mail], null)).toEqual({ accountId: 'bank', twin: null })
})

test('the same amount from another account is asked', () => {
  expect(match([mail], 'cash')).toEqual({
    accountId: 'cash',
    twin: 'QRIS WARUNG, Rp48.500',
  })
})

test('a payment that came from another picture is asked', () => {
  expect(match([mail], 'bank', ['mail']).twin).toBe('QRIS WARUNG, Rp48.500')
  expect(match([mail], null, ['mail'])).toEqual({
    accountId: null,
    twin: 'QRIS WARUNG, Rp48.500',
  })
})

test('two payments that both fit do not choose the account', () => {
  const other = { ...mail, id: 'other', account_id: 'cash' }
  expect(match([mail, other], null).accountId).toBeNull()
})

test('another day, amount or direction is nothing alike', () => {
  const others = [
    { ...mail, amount: 48_000 },
    { ...mail, transaction_date: '2026-12-26' },
    { ...mail, type: 'pemasukan' },
  ]
  expect(match(others, 'cash')).toEqual({ accountId: 'cash', twin: null })
})
