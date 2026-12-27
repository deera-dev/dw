import PostalMime from 'postal-mime'
import { expect, test } from 'vitest'
import { readMail } from './read-mail'
import { sampleMail } from './sample-mail'

const read = async (html: string, subject: string) =>
  readMail(await PostalMime.parse(sampleMail({ html, subject })))

const paragraphs = (lines: string[]) =>
  `<table><tr><td>${lines.map((line) => `<p>\r\n  ${line}\r\n</p>`).join('')}</td></tr></table>`

const rows = (pairs: [string, string][]) =>
  `<table>${pairs.map(([label, value]) => `<tr><td>${label}</td><td><b> ${value} </b></td></tr>`).join('')}</table>`

const occurredAt = '2026-12-27T05:10:00.000Z'

test('money coming in that is only said to have arrived', async () => {
  const html = paragraphs([
    'Halo <strong>ORANG</strong>,',
    'Rp1.250.000,00 dari KANTOR CONTOH udah masuk ke Tabungan kamu.',
    'Nominal Transfer',
    'Rp1.250.000,00',
    'Pengirim',
    'KANTOR CONTOH<br>Bank Lain • 000000000000',
    'Dikirim ke',
    'Tabungan',
    'Tanggal &amp; Waktu',
    '27 Des 2026, 12:10 WIB',
  ])
  expect(await read(html, 'Transfer dari KANTOR CONTOH udah masuk')).toEqual({
    direction: 'in',
    amount: 1_250_000,
    merchant: 'KANTOR CONTOH, Bank Lain',
    isCash: false,
    occurredAt,
  })
})

test('a code payment names the shop without its town', async () => {
  const html = paragraphs([
    'Kamu berhasil bayar Rp35.000,00 ke Kedai Contoh dari Tabungan.',
    'Nominal Bayar',
    'Rp35.000,00',
    'Total Bayar',
    'Rp35.000,00',
    'Metode Pembayaran',
    'QRIS',
    'Penerima',
    'Kedai Contoh<br>KOTA CONTOH',
    'Merchant PAN',
    '0000000000000000000',
    'Tanggal &amp; waktu',
    '27 Des 2026, 12:10 WIB',
  ])
  expect(await read(html, 'Pembayaran QRIS berhasil')).toEqual({
    direction: 'out',
    amount: 35_000,
    merchant: 'Kedai Contoh',
    isCash: false,
    occurredAt,
  })
})

test('a transfer names the bank, so two accounts of one person stay apart', async () => {
  const html = (bank: string) =>
    paragraphs([
      'Halo <strong>ORANG CONTOH</strong>,',
      'Nominal Transfer',
      'Rp200.000,00',
      'Metode &amp; Biaya Transfer',
      'BI-Fast • <s>Rp2.500,00</s> <span>Gratis</span>',
      'Total',
      'Rp200.000,00',
      'Penerima',
      `Orang Contoh<br>${bank} • 0000000000`,
      'Tujuan',
      'Transfer Dana',
      'Tanggal &amp; Waktu',
      '27 Des 2026, 12:10 WIB',
    ])
  const subject = 'Transfer ke Orang Contoh berhasil'
  expect(await read(html('Bank Satu'), subject)).toMatchObject({
    direction: 'out',
    amount: 200_000,
    merchant: 'Orang Contoh, Bank Satu',
    occurredAt,
  })
  expect(await read(html('Bank Dua'), subject)).toMatchObject({
    merchant: 'Orang Contoh, Bank Dua',
  })
})

test('a transfer without labels for both sides names the bank too', async () => {
  const html = paragraphs([
    'Nominal',
    'Rp20.000,00',
    'Orang Contoh',
    'Rekening Contoh',
    'ORANG CON...',
    'Bank Lain<br>0000 0000 00',
    'Biaya Admin',
    'Rp2.500,00',
    'Hadiah',
    '-Rp2.500,00',
    'Total',
    'Rp20.000,00',
    'Tgl &amp; Jam Transaksi',
    '27 Des 2026 12:10:00 WIB',
    'Tipe Transaksi',
    'BI-FAST',
  ])
  expect(await read(html, 'Transaksimu Berhasil')).toMatchObject({
    direction: 'out',
    amount: 20_000,
    merchant: 'ORANG CON..., Bank Lain',
    occurredAt,
  })
})

test('a wallet receipt with the state and the moment outside its table', async () => {
  const html = `<h3>Toko Contoh</h3><p>Pembayaran Berhasil - <span>Rp45.500</span></p>
    <p>27 Des 2026, 12:10</p>${rows([
      ['Nama Acquirer', 'Contoh Pay'],
      ['Nama Toko', 'Toko Contoh'],
      ['Lokasi', 'KOTA CONTOH, 00000 ID'],
      ['No. Resi (Kode Transaksi)', '00aa00aa'],
      ['Kode Approval', '000000'],
      ['Metode Pembayaran', 'Saldo Contoh'],
      ['Pembayaran', 'Rp45.000'],
      ['Tip', 'Rp500'],
      ['<strong>Total</strong>', 'Rp45.500'],
    ])}`
  expect(await read(html, 'Contoh Payment Receipt')).toEqual({
    direction: 'out',
    amount: 45_500,
    merchant: 'Toko Contoh',
    isCash: false,
    occurredAt,
  })
})

test('a virtual account paid through a payment service', async () => {
  const html = rows([
    ['Status :', 'Berhasil'],
    ['No. Referensi :', '0000000000000000000'],
    ['Tanggal Transaksi :', '27 Desember 2026, 12:10'],
    ['Penyedia Jasa :', 'PT CONTOH PEMBAYARAN'],
    ['Nomor Virtual Account :', '0000000000000000'],
    ['Nama Virtual Account :', 'ORANG CONTOH'],
    ['Bank Tujuan :', 'BANK CONTOH'],
    ['Jumlah :', 'Rp150.250,00'],
    ['Jenis Pembayaran :', 'Full'],
  ])
  expect(await read(html, 'Transfer Virtual Account Berhasil')).toEqual({
    direction: 'out',
    amount: 150_250,
    merchant: 'PT CONTOH PEMBAYARAN, ORANG CONTOH',
    isCash: false,
    occurredAt,
  })
})

test.each([
  ['0000000000000000', 'ORANG CONTOH'],
  ['Bank Lain • 0000000000', 'ORANG CONTOH, Bank Lain'],
])('a destination in a column beside the source, then %s', async (place, merchant) => {
  const html = `<div>Kamu baru aja melakukan pembayaran dengan detail sebagai berikut:</div>
    <table><tr><td><table><tr><td><b>Tujuan</b></td></tr><tr><td>ORANG CONTOH</td></tr>
    <tr><td>${place}</td></tr></table></td><td></td><td><table>
    <tr><td><b>Sumber dana</b></td></tr><tr><td>ORANG LAIN</td></tr>
    <tr><td>TABUNGAN • *******000</td></tr></table></td></tr></table>${rows([
      ['Tanggal', '27-Des-2026'],
      ['Waktu', '12:10 WIB'],
      ['Nominal', 'Rp90.000'],
      ['Biaya admin', 'Rp1.000'],
      ['Total', 'Rp91.000'],
      ['Reference ID', '00000000000000000000'],
    ])}`
  expect(await read(html, 'Transaksi berhasil!')).toMatchObject({
    direction: 'out',
    amount: 91_000,
    merchant: merchant,
    occurredAt,
  })
})

test('a notice about a new sign-in is left out', async () => {
  const html = paragraphs(['Kamu sudah masuk dari perangkat baru.', '27 Des 2026, 12:10'])
  expect(await read(html, 'Kamu sudah masuk dari perangkat baru')).toBe('other')
})
