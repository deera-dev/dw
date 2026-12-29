import { expect, test } from 'vitest'
import { readFrom } from './sample-items'

const INTERNET = 'tagihan@net.example'
const CREDIT = 'cicilan@kredit.example'

const bill = [
  'Nomor Pelanggan / <em>Customer ID</em>: 0011223',
  'Nomor Tagihan / <em>Billing Number</em>: #77',
  'Bulan Tagihan / <em>Billing Month</em>: Desember 2026',
  'Tanggal Jatuh Tempo / <em>Due Date</em>: 21 Desember 2026',
  'Tagihan Bulan ini / <em>Current Charges</em>: Rp. 250,000',
]

test('a new bill has its month, its last day and its amount', async () => {
  const { items } = await readFrom(INTERNET, 'Tagihan Baru', bill)
  expect(items).toEqual([
    expect.objectContaining({
      kind: 'bill',
      state: 'open',
      label: 'Internet Contoh',
      customer: '0011223',
      period: '2026-12-01',
      day: '2026-12-21',
      amount: 250_000,
      choices: null,
    }),
  ])
})

test('a paid bill is done, even when the mail names no month', async () => {
  const { items } = await readFrom(
    INTERNET,
    'Selamat, pembayaran tagihan Anda BERHASIL',
    ['No Pelanggan', '0011223', 'Tanggal Pembayaran', '20 DEC 2026', 'Sisa Tagihan', '0'],
  )
  expect(items).toMatchObject([{ state: 'done', customer: '0011223', period: null }])
})

test('an instalment comes back every month', async () => {
  const { items } = await readFrom(CREDIT, 'Selamat bergabung', [
    'Nomor Perjanjian : 99-88',
    'Cicilan ke : 1',
    'Jatuh Tempo : 15 Januari 2027',
    'Jumlah Cicilan : Rp1.500.000,-',
  ])
  expect(items).toMatchObject([
    {
      state: 'open',
      repeats: true,
      customer: '9988',
      period: '2027-01-01',
      day: '2027-01-15',
      amount: 1_500_000,
    },
  ])
})

test('a letter about an unpaid month opens that month without a day', async () => {
  const { items } = await readFrom(CREDIT, 'Pemberitahuan Cicilan', [
    'Kami lihat kamu masih menunggak pembayaran cicilan untuk bulan Desember 2026.',
  ])
  expect(items).toMatchObject([{ state: 'open', period: '2026-12-01', day: null }])
})

test.each([
  ['Promo akhir tahun', ['Diskon cicilan sampai Rp500.000']],
  ['Cara membayar tagihan', ['Pembayaran bisa lewat bank mana saja.']],
])('"%s" says nothing about a bill', async (subject, lines) => {
  expect((await readFrom(INTERNET, subject, lines)).items).toEqual([])
})

test('a receipt from a shop closes the bill of the company it names', async () => {
  const { items } = await readFrom(
    'struk@pasar.example',
    'Selamat, pembayaran Kredit Contoh Anda BERHASIL',
    [
      'Nomor Pelanggan',
      '9988',
      'Jatuh Tempo',
      '15/12/2026',
      'Total Tagihan',
      'Rp 1.500.000',
      'Angsuran',
      'Rp 1.450.000',
    ],
  )
  expect(items).toMatchObject([
    {
      state: 'done',
      label: 'Cicilan Contoh',
      repeats: true,
      period: '2026-12-01',
      day: '2026-12-15',
      amount: 1_450_000,
    },
  ])
})

test.each([
  ['a company DW does not follow', 'Tagihanmu telah lunas', ['Produk: Air Contoh']],
  ['a bill that is not paid yet', 'Tagihan netcontoh', ['Netcontoh belum lunas']],
])('a receipt for %s is left out', async (_, subject, lines) => {
  expect((await readFrom('struk@pasar.example', subject, lines)).items).toEqual([])
})

test('a subscription tells the day it renews, and when it ends', async () => {
  const from = 'toko@aplikasi.example'
  const renews = await readFrom(
    from,
    'Your subscription for Musik Contoh will renew on Jan 4, 2027',
    ['Next payment', 'Rp 60.000/month', 'Payment date', 'Jan 4, 2027'],
  )
  expect(renews.items).toMatchObject([
    {
      label: 'Musik Contoh',
      day: '2027-01-04',
      amount: 60_000,
      isAutomatic: true,
      state: 'open',
    },
  ])
  const ended = await readFrom(
    from,
    'Your Musik Contoh subscription has been canceled',
    [],
  )
  expect(ended.items).toMatchObject([{ label: 'Musik Contoh', state: 'cancelled' }])
  expect((await readFrom(from, 'Your order receipt', ['Rp 60.000'])).items).toEqual([])
})

test('a notice without a day asks for the day, once a year', async () => {
  const { items } = await readFrom(
    'pajak@samsat.example',
    'Pajak kendaraanmu jatuh tempo sebentar lagi',
    ['Segera bayar.'],
  )
  expect(items).toMatchObject([
    { label: 'Pajak kendaraan', period: '2026-01-01', choices: [] },
  ])
})

test.each([
  ['Tagihan Baru', [...bill, 'Kode OTP kamu: 123456']],
  ['Kode verifikasi', bill],
  ['Tagihan Baru', [...bill, 'Kata sandi baru: contoh']],
])('a mail with a code or a password is not read', async (subject, lines) => {
  expect(await readFrom(INTERNET, subject, lines)).toEqual({ items: [], food: null })
})
