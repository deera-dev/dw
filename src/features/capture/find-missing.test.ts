import { expect, test } from 'vitest'
import type { MoneyNote, ReminderNote } from './entry'
import { findMissing } from './find-missing'
import type { NoteLine, Receipt } from './note-line'

const now = new Date('2026-12-27T10:00:00+07:00')

const money: MoneyNote = {
  kind: 'money',
  direction: 'out',
  amount: 48_500,
  label: 'Warung Contoh',
  accountName: null,
  date: '2026-12-27',
}

const receipt: Receipt = {
  key: 'picture-one:out:2026-12-27:48500:1',
  picture: 'one',
  time: null,
  doubts: [],
  amounts: [48_500],
  twin: null,
  items: [],
}

const clear: NoteLine = {
  id: 'one',
  entry: money,
  accountId: 'bank',
  toAccountId: null,
  category: 'Makan',
  receipt,
  record: null,
}

const missing = (patch: Partial<NoteLine>) => findMissing({ ...clear, ...patch }, now)

test('money that is clear misses nothing', () => {
  expect(missing({})).toEqual([])
  expect(missing({ receipt: { ...receipt, doubts: ['merchant'] } })).toEqual([])
})

test('only what is not certain is asked', () => {
  expect(missing({ accountId: null, category: '' })).toEqual(['account', 'category'])
  expect(missing({ entry: { ...money, amount: 0 } })).toEqual(['amount'])
  const unsure: Receipt = {
    ...receipt,
    doubts: ['parts', 'date', 'account'],
    twin: 'Kopi',
  }
  expect(missing({ receipt: unsure })).toEqual(['twin', 'amount', 'date', 'account'])
})

test('a transfer needs two accounts and no category', () => {
  const entry: MoneyNote = { ...money, direction: 'transfer' }
  expect(missing({ entry, category: '' })).toEqual(['toAccount'])
  expect(missing({ entry, category: '', toAccountId: 'bank' })).toEqual(['toAccount'])
  expect(missing({ entry, category: '', toAccountId: 'wallet' })).toEqual([])
})

test('a reminder is asked when its hour can be read in two ways or is over', () => {
  const entry: ReminderNote = {
    kind: 'reminder',
    title: 'arisan',
    category: 'umum',
    recurrence: 'sekali',
    date: '2026-12-28',
    time: '09:00',
    otherTime: null,
  }
  expect(missing({ entry, receipt: null })).toEqual([])
  expect(missing({ entry: { ...entry, otherTime: '21:00' } })).toEqual(['time'])
  expect(missing({ entry: { ...entry, date: '2026-12-26' } })).toEqual(['time'])
})

test('body records and plans are never asked', () => {
  const entry = { kind: 'weight', kilograms: 60 } as const
  expect(missing({ entry, accountId: null, category: '', receipt: null })).toEqual([])
})
