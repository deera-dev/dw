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
  items: [],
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
  const [reading] = checkReceipt(answer, now, 'Struk', ['Telur']).readings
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
    amounts: [48_500],
    items: [],
  })
})

const eggs = {
  name: 'Telur Ayam 10 Butir',
  listName: 'Telur',
  quantity: 1,
  unit: 'piece' as const,
  total: 28_500,
}

test('the things on a receipt count towards its total', () => {
  const patch = { items: [eggs, { ...eggs, name: 'Beras', total: 22_000 }] }
  expect(check({ ...patch, parts: [-2_000] }).doubts).toEqual([])
  expect(check({ ...patch, parts: [] }).doubts).toEqual(['parts'])
})

test('a thing scanned twice is one, and one that is not clear is left out', () => {
  const { items, doubts } = check({
    items: [
      eggs,
      { ...eggs, name: 'Gula', total: null },
      { ...eggs, name: 'Apel', quantity: 0.532, unit: 'kg', total: 21_280 },
      { ...eggs, name: 'Roti', quantity: 1.5 },
      eggs,
    ],
    parts: [],
  })
  expect(items).toEqual([
    { ...eggs, quantity: 2, total: 57_000 },
    { ...eggs, name: 'Apel', quantity: 0.532, unit: 'kg', total: 21_280 },
  ])
  expect(doubts).toEqual([])
})

test('a title that is not on the shopping list is not kept', () => {
  const answer = { transactions: [{ ...lunch, items: [eggs] }] }
  const [reading] = checkReceipt(answer, now, 'Struk', ['Beras']).readings
  expect(reading?.items).toEqual([{ ...eggs, listName: null }])
})

test('an amount that does not match the receipt is asked', () => {
  expect(check({ amount: 45_800 }).doubts).toEqual(['amount'])
  expect(check({ parts: [30_000, 14_000] })).toMatchObject({
    doubts: ['parts'],
    amounts: [48_500, 44_000],
  })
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

test('a small picture is sent as it is', () => {
  expect(fitPicture(600, 900)).toEqual({ width: 600, height: 900 })
})

test.each([
  [3024, 4032, 1100],
  [1080, 2400, 850],
])('a picture of %i by %i costs less and stays readable', (width, height, narrowest) => {
  const small = fitPicture(width, height)
  const patches = Math.ceil(small.width / 28) * Math.ceil(small.height / 28)
  expect(patches).toBeLessThanOrEqual(2400)
  expect(small.width / small.height).toBeCloseTo(width / height, 2)
  expect(small.width).toBeGreaterThan(narrowest)
})
