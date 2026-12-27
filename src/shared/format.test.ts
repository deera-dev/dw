import { expect, test } from 'vitest'
import {
  formatDay,
  formatMonth,
  formatNumber,
  formatRupiah,
  formatShortAmount,
  formatShortMonth,
  formatTime,
} from './format'

test.each([
  [0, 'Rp0'],
  [950, 'Rp950'],
  [4_850_000, 'Rp4.850.000'],
  [-1_250_000, '-Rp1.250.000'],
  [1_234.6, 'Rp1.235'],
  [-0.2, 'Rp0'],
])('writes %s as %s', (value, text) => {
  expect(formatRupiah(value)).toBe(text)
})

test('writes a plain number with dots', () => {
  expect(formatNumber(412_000)).toBe('412.000')
})

test('writes the time on the clock at home', () => {
  expect(formatTime('2026-03-10T12:05:00Z')).toBe('19.05')
})

test.each([
  ['2026-03-10', 'Hari ini'],
  ['2026-03-09', 'Kemarin'],
  ['2026-03-08', 'Minggu, 8 Mar'],
])('calls %s %s', (date, text) => {
  expect(formatDay(date, '2026-03-10')).toBe(text)
})

test('writes months from a full date too', () => {
  expect(formatMonth('2026-08-01')).toBe('Agustus 2026')
  expect(formatShortMonth('2026-08-01T00:00:00+00:00')).toBe('Agu')
})

test.each([
  [500, '500'],
  [25_000, '25 rb'],
  [1_850_000, '1,9 jt'],
  [2_000_000, '2 jt'],
])('shortens %s to %s', (value, text) => {
  expect(formatShortAmount(value)).toBe(text)
})
