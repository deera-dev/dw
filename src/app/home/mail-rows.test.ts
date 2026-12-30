import { expect, test } from 'vitest'
import { mailItem, parcel, trip } from '@/test/mail-items'
import { mailRows } from './mail-rows'

const TODAY = '2026-12-10'

const lines = (rows: { label: string; value: string }[]) =>
  rows.map(({ label, value }) => `${label}: ${value}`)

test('the first page shows only what is near or has to be ready', () => {
  const rows = mailRows(
    [
      mailItem('near'),
      mailItem('late', { label: 'Air Contoh', day: '2026-12-08' }),
      mailItem('far', { day: '2026-12-20' }),
      mailItem('renews', { is_automatic: true }),
      mailItem('question', { status: 'asking', day: null, choices: [] }),
      parcel('cash', { pays_cash: true }),
      parcel('paid'),
      trip('trip'),
    ],
    TODAY,
  )
  expect(lines(rows)).toEqual([
    'Dari email: 1 perlu dijawab',
    'Lewat 2 hari: Bayar Air Contoh',
    '2 hari lagi: Bayar Internet Contoh',
    'Paket: Rp85.000 tunai',
    '4 hari lagi: Kereta A ke B',
  ])
})

test('what is due today is already among the reminders, tomorrow has its own list', () => {
  const items = [
    mailItem('today', { day: TODAY }),
    mailItem('next', { day: '2026-12-11' }),
  ]
  expect(lines(mailRows(items, TODAY))).toEqual(['1 hari lagi: Bayar Internet Contoh'])
  expect(mailRows(items, TODAY, { isTomorrowShown: true })).toEqual([])
})

test('a bill the money plan already asks for is said once', () => {
  const items = [mailItem('bill'), mailItem('other', { label: 'Air Contoh' })]
  expect(lines(mailRows(items, TODAY, { plannedBills: ['Internet'] }))).toEqual([
    '2 hari lagi: Bayar Air Contoh',
  ])
})
