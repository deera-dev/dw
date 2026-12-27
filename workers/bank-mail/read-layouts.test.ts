import PostalMime from 'postal-mime'
import { expect, test } from 'vitest'
import { readMail } from './read-mail'
import { sampleMail, table } from './sample-mail'

const read = async (html: string, subject = 'Contoh Transaksi') =>
  readMail(await PostalMime.parse(sampleMail({ html, subject })))

const done = { Status: 'Berhasil', 'Tanggal Transaksi': '27 Des 2026 12:10:05' }

const cells = (lines: string[]) =>
  `<table>${lines.map((line) => `<tr><td><div>${line}</div></td></tr>`).join('')}</table>`

test('a payment to a virtual account keeps the product and its customer', async () => {
  const rows = {
    ...done,
    'Jenis Transaksi': 'Transfer ke Virtual Account',
    'Dari Rekening': '0000xxxx00',
    Nama: 'CONTOH ORXXX',
    'Nama Perusahaan/Produk': 'PT CONTOH INDONESIA / DOMPET CONTOH',
    'Nominal Bayar': 'IDR 50,000.00',
    'Total Bayar': 'IDR 51,000.00',
    Keterangan: '',
  }
  expect(await read(table(rows))).toMatchObject({
    amount: 51_000,
    merchant: 'DOMPET CONTOH, CONTOH ORXXX',
  })
})

test('a transfer inside the bank names the amount of the other side', async () => {
  const rows = {
    ...done,
    'Jenis Transfer': 'Transfer ke rekening',
    'Mata Uang Tujuan': 'IDR - Indonesian Rupiah',
    'Nama Penerima': 'ORANG CONTOH',
    'Nominal Tujuan': 'IDR 1,250,000.00',
    Berita: '-',
  }
  expect(await read(table(rows))).toMatchObject({
    direction: 'out',
    amount: 1_250_000,
    merchant: 'ORANG CONTOH',
    occurredAt: '2026-12-27T05:10:05.000Z',
  })
})

test('the fee of a transfer to another bank is spent too', async () => {
  const rows = {
    ...done,
    'Jenis Transfer': 'Transfer ke BANK LAIN',
    'Nama Penerima': 'ORANG CONTOH',
    Nominal: 'IDR 1,000,000.00',
    Biaya: 'IDR 2,500.00',
  }
  expect(await read(table(rows))).toMatchObject({ amount: 1_002_500 })
})

test.each([
  ['Tarik Tunai', 'out'],
  ['Setor Tunai', 'in'],
])('%s moves cash and is not a shop', async (name, direction) => {
  const rows = {
    ...done,
    'Jenis Transfer': `Cardless - ${name}`,
    'Nama Penerima': 'ORANG CONTOH',
    Nominal: 'IDR 300,000.00',
  }
  expect(await read(table(rows), `${name} Berhasil`)).toMatchObject({
    direction,
    isCash: true,
    amount: 300_000,
    merchant: `Cardless - ${name}`,
  })
})

test('a card purchase without labels for both sides', async () => {
  const html = cells([
    'Hai <strong>Contoh</strong>,<br>Ini detail transaksi kamu:',
    'Total Bayar',
    '<span>Rp</span><span>81.000</span><span>,76</span>',
    'Orang Contoh',
    'Rekening Contoh',
    'TOKO* CONTOH',
    'Kartu Contoh<br>•••• •••• •••• 0000',
    'Tgl &amp; Jam Transaksi',
    '27 Des 2026 12:10:05 WIB',
    'Tipe Transaksi',
    'Debit Online',
    'Tipe Otentikasi',
    'Transaksi tanpa OTP',
    'No. Ref',
    '12345678',
  ])
  expect(await read(html, 'Transaksimu Berhasil')).toEqual({
    direction: 'out',
    amount: 81_000,
    merchant: 'TOKO* CONTOH',
    isCash: false,
    occurredAt: '2026-12-27T05:10:05.000Z',
  })
})

test.each([[[]], [['“makan siang”']]])(
  'money coming in without labels for both sides, note %j',
  async (note) => {
    const html = cells([
      'Ada transaksi masuk ke rekening kamu. Ini detailnya:',
      'Nominal Transfer',
      'Rp82.000,00',
      ...note,
      'KANTOR CONTOH',
      'Bank Lain',
      'Orang Contoh',
      'Rekening Contoh<br>0000 0000 0000',
      'Tgl &amp; Jam Transaksi',
      '27 Des 2026 12:10:05 WIB',
      'Tipe Transaksi',
      'BI-FAST',
    ])
    expect(await read(html, 'Info Transaksi Masuk')).toMatchObject({
      direction: 'in',
      amount: 82_000,
      merchant: 'KANTOR CONTOH',
    })
  },
)

test('a top-up with the wallet under its destination and a date without a label', async () => {
  const html = cells([
    'Informasi transaksi kamu<br><strong>27 Desember 2026, 00:03:12 WIB</strong>',
    'Total Transaksi<br><strong>Rp20.000</strong>',
    'Sumber Dana',
    'ORANG CONTOH<br>BANK CONTOH<br>0000 **** 000',
    'Tujuan',
    '<strong>DOMPET CONTOH</strong><br>ORANG LAIN<br>080000000000',
    'Nominal',
    'Rp20.000',
    'Biaya Admin',
    'Rp0',
  ])
  expect(await read(html, 'Top Up Berhasil')).toEqual({
    direction: 'out',
    amount: 20_000,
    merchant: 'DOMPET CONTOH, ORANG LAIN',
    isCash: false,
    occurredAt: '2026-12-26T17:03:12.000Z',
  })
  expect(await read(html, 'Top Up Tidak Berhasil')).toBe('other')
})
