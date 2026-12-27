import { expect, test } from 'vitest'
import type { MoneyNote, ReminderNote } from './entry'
import { findLineProblem } from './line-problem'

const now = new Date('2026-12-27T10:00:00+07:00')

const fuel: MoneyNote = {
  kind: 'money',
  direction: 'out',
  amount: 100_000,
  label: 'bensin',
  accountName: null,
  date: '2026-12-27',
}

const checkup: ReminderNote = {
  kind: 'reminder',
  title: 'kontrol',
  category: 'kontrol_dokter',
  recurrence: 'sekali',
  date: '2027-01-01',
  time: '09:00',
  otherTime: null,
}

function check(
  entry: MoneyNote | ReminderNote,
  accountId: string | null = 'bank',
  toAccountId: string | null = null,
) {
  const line = { id: 'line', category: '', receipt: null, record: null }
  return findLineProblem({ ...line, entry, accountId, toAccountId }, now)
}

test('money needs an amount and an account', () => {
  expect(check(fuel)).toBeNull()
  expect(check({ ...fuel, amount: 0 })).toBe('Isi jumlahnya.')
  expect(check(fuel, null)).toBe('Pilih akun.')
})

test('moving money needs two different accounts', () => {
  const topUp: MoneyNote = { ...fuel, direction: 'transfer' }
  expect(check(topUp, 'bank', 'wallet')).toBeNull()
  for (const toAccountId of [null, 'bank']) {
    expect(check(topUp, 'bank', toAccountId)).toBe('Pilih dua akun yang berbeda.')
  }
})

test('a reminder needs a title and a time that is still ahead', () => {
  expect(check(checkup)).toBeNull()
  expect(check({ ...checkup, title: ' ' })).toBe('Isi dulu mau diingatkan soal apa.')
  expect(check({ ...checkup, date: '2026-12-26' })).toBe(
    'Waktunya sudah lewat. Pilih yang masih nanti.',
  )
  expect(check({ ...checkup, date: '2026-12-26', recurrence: 'harian' })).toBeNull()
})
