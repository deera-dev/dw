import { expect, test } from 'vitest'
import { readMoment, readRupiah } from './values'

test.each([
  ['Rp 1.234.567,00', 1_234_567],
  ['IDR 1,234,567.00', 1_234_567],
  ['Rp50.000', 50_000],
  ['Rp 7500', 7_500],
  ['Rp0', null],
  ['USD 12.00', null],
  ['50.000', null],
])('reads the amount in %s', (text, amount) => {
  expect(readRupiah(text)).toBe(amount)
})

test.each([
  ['27-12-2026 10:11:12 WIB', '2026-12-27T03:11:12.000Z'],
  ['27/12/2026 10.11', '2026-12-27T03:11:00.000Z'],
  ['27 Des 2026, 10:11 WITA', '2026-12-27T02:11:00.000Z'],
  ['5 August 2026 23:59', '2026-08-05T16:59:00.000Z'],
  ['2026-12-27 00:05:00', '2026-12-26T17:05:00.000Z'],
  ['31-02-2026 10:00', null],
  ['27-12-2026', null],
])('reads the moment in %s', (text, moment) => {
  expect(readMoment(text)).toBe(moment)
})
