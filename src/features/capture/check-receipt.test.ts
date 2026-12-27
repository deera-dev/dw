import { expect, test } from 'vitest'
import { checkReceipt, readPrinted, tidyLabel } from './check-receipt'
import type { ReceiptTransaction } from './receipt-answer'
import { fitPicture } from './shrink-picture'

const now = new Date('2026-12-27T10:00:00+07:00')

const lunch: ReceiptTransaction = {
  direction: 'out',
  isFinished: true,
  merchant: 'Warung Contoh',
  printedTotal: 'Rp 48.500',
  amount: 48_500,
  parts: [30_000, 14_000, 4_500],
  date: '2026-12-26',
  time: '12:40',
  account: 'BCA',
  toAccount: null,
  category: 'Makan',
  unsure: [],
}

function check(patch: Partial<ReceiptTransaction>) {
  const answer = { transactions: [{ ...lunch, ...patch }] }
  const [reading] = checkReceipt(answer, now, 'Struk').readings
  if (!reading) throw new Error('Nothing was read')
  return reading
}

test.each([
  ['Rp 25.000', 25_000],
  ['25,000', 25_000],
  ['Rp25.000,00', 25_000],
  ['IDR 1,250,000.00', 1_250_000],
  ['-Rp1.250.000', 1_250_000],
  ['TOTAL 7500', 7_500],
  ['kosong', null],
])('reads the printed total %s', (text, amount) => {
  expect(readPrinted(text)).toBe(amount)
})

test('a clear receipt has no doubts', () => {
  expect(check({})).toEqual({
    entry: {
      kind: 'money',
      direction: 'out',
      amount: 48_500,
      label: 'Warung Contoh',
      accountName: 'BCA',
      date: '2026-12-26',
    },
    toAccountName: null,
    category: 'Makan',
    time: '12:40',
    doubts: [],
  })
})

test('an amount that does not match the receipt is asked', () => {
  expect(check({ amount: 45_800 }).doubts).toEqual(['amount'])
  expect(check({ parts: [30_000, 14_000] }).doubts).toEqual(['parts'])
  expect(check({ parts: [50_000, -1_500] }).doubts).toEqual([])
  expect(check({ unsure: ['amount'] }).doubts).toEqual(['amount'])
  expect(check({ amount: 48_500.5 })).toMatchObject({
    entry: { amount: 0 },
    doubts: ['amount'],
  })
})

test('a day that cannot be right becomes today and is asked', () => {
  for (const date of [null, '2026-12-28', '2024-12-26', '2026-02-30']) {
    expect(check({ date })).toMatchObject({
      entry: { date: '2026-12-27' },
      doubts: ['date'],
    })
  }
  expect(check({ time: '25:10' }).time).toBeNull()
})

test('a receipt without a shop is still kept', () => {
  const reading = check({ merchant: null })
  expect(reading.entry.label).toBe('Struk')
  expect(reading.doubts).toEqual(['merchant'])
})

test('account, card and phone numbers never reach the label', () => {
  expect(tidyLabel('Ibu Contoh 0123456789')).toBe('Ibu Contoh')
  expect(tidyLabel('Ibu Contoh ****6789 BCA')).toBe('Ibu Contoh BCA')
  expect(tidyLabel('Contoh 0812-3456-7890')).toBe('Contoh')
  expect(tidyLabel('Toko 24 Jam')).toBe('Toko 24 Jam')
})

test('what was not paid is left out and counted', () => {
  const answer = { transactions: [lunch, { ...lunch, isFinished: false }] }
  const { readings, unfinished } = checkReceipt(answer, now, 'Struk')
  expect(readings).toHaveLength(1)
  expect(unfinished).toBe(1)
})

test('only moving money keeps the second account', () => {
  expect(check({ toAccount: 'OVO' }).toAccountName).toBeNull()
  const topUp = check({ direction: 'transfer', toAccount: 'OVO' })
  expect(topUp).toMatchObject({ toAccountName: 'OVO', category: '' })
})

test.each([
  [1080, 2400, 1080, 2400],
  [600, 900, 600, 900],
])('a picture of %i by %i is sent as it is', (width, height, newWidth, newHeight) => {
  expect(fitPicture(width, height)).toEqual({ width: newWidth, height: newHeight })
})

test('a large photo becomes no larger than what Claude looks at', () => {
  const { width, height } = fitPicture(3024, 4032)
  expect(Math.max(width, height)).toBeLessThanOrEqual(2576)
  expect(Math.ceil(width / 28) * Math.ceil(height / 28)).toBeLessThanOrEqual(4784)
  expect(width / height).toBeCloseTo(0.75, 2)
  expect(width).toBeGreaterThan(1600)
})
