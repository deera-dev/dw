import { formatNumber, formatRupiah, formatTime } from './format'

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
