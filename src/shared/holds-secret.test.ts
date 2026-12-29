import { expect, test } from 'vitest'
import { holdsSecret } from './holds-secret'

test.each([
  'nomor KTP Contoh 3171234567890001',
  'NIK 3171 2345 6789 0001',
  'kartu 4111-1111-1111-1111',
  'no rekening contoh 1234567890',
  'paspor A1234567',
  'password wifi: kucing123',
  'pin atm 482913',
  'kode otp 991204',
  'sandinya = rahasia',
])('%s is never kept', (text) => {
  expect(holdsSecret(text)).toBe(true)
})

test.each([
  'gaji masuk Rp12.500.000 ke rekening contoh',
  'transfer 1.250.000 dari rekening A',
  'telepon tukang 081234567890',
  'STNK motor habis 5 maret 2027',
  'SIM habis 12 maret 2028',
  'ukuran sepatu Wulan 38',
  'pinjam 200rb ke kakak',
  'makan siang 45000 pakai kartu',
  'bayar kartu kredit 1500000',
])('%s is an ordinary note', (text) => {
  expect(holdsSecret(text)).toBe(false)
})
