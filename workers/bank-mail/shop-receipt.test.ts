import PostalMime from 'postal-mime'
import { expect, test } from 'vitest'
import { sampleMail } from './sample-mail'
import { readReceipt } from './shop-receipt'

const read = async (lines: string[]) =>
  readReceipt(
    await PostalMime.parse(
      sampleMail({ html: lines.map((line) => `<div>${line}</div>`).join('') }),
    ),
    'Bank Contoh',
  )

const order = [
  'TOTAL',
  'Rp 60500',
  'TANGGAL | WAKTU',
  '27 Dec 26 12:10 +0700',
  'Jenis Kendaraan:',
  'Antar Makanan',
  'Pesanan ID',
  'A-CONTOH',
  'Pesanan Dari:',
  'Warung Contoh',
  'Detail Pembayaran:',
  'Bank Contoh',
  'Detail Pembayaran:',
  'Jumlah:',
  '2x nasi contoh',
  'Rp 70000',
  'Subtotal',
  'Rp 70000',
  'Potongan',
  '- Rp 9500',
  'Anda membayar',
  'Rp 60.500,00',
]

test('a food order counts what was paid, not what the food cost', async () => {
  expect(await read(order)).toEqual({
    direction: 'out',
    amount: 60_500,
    merchant: 'Warung Contoh',
    isCash: false,
    occurredAt: '2026-12-27T05:10:00.000Z',
    order: 'A-CONTOH',
  })
})

test('a shopping order with the method and the amount on one line', async () => {
  const lines = [
    'Diantar pada',
    '27 Dec 26 12:10 +0700',
    'No. Order (Pesanan)',
    'A-CONTOH',
    'Dipesan dari:',
    'Toko Contoh',
    'Metode Pembayaran:',
    'Bank Contoh : Rp 41000',
    'Total (Including tax)',
    'Rp 41000',
  ]
  expect(await read(lines)).toMatchObject({ amount: 41_000, merchant: 'Toko Contoh' })
})

test('a receipt of an unknown shape is counted as unread', async () => {
  expect(await read(['Detail Pembayaran:', 'Bank Contoh', 'Jumlah akhir'])).toBe('unread')
})
