import { expect, test } from 'vitest'
import { readFrom } from './sample-items'

const SHOP = 'info@pasar.example'

const parcel = (number: string, shop: string, total: string) => [
  `No. Pesanan: #${number}`,
  `Penjual: ${shop}`,
  'Barang yang jadi rahasia',
  `Total Pembayaran: ${total}`,
]

test('a parcel paid at the door asks for cash and keeps no item names', async () => {
  const { items } = await readFrom(SHOP, 'Pesanan COD #CONTOH0001 Telah Dikonfirmasi', [
    'Mohon persiapkan uang tunai.',
    ...parcel('CONTOH0001', 'Toko Satu', 'Rp 85,000'),
  ])
  expect(items).toMatchObject([
    {
      kind: 'order',
      state: 'open',
      number: 'CONTOH0001',
      title: 'Toko Satu',
      amount: 85_000,
      paysCash: true,
      day: null,
    },
  ])
  expect(JSON.stringify(items)).not.toContain('rahasia')
})

test('one payment for two shops gives two parcels', async () => {
  const { items } = await readFrom(SHOP, 'Pembayaranmu Berhasil Dikonfirmasi', [
    ...parcel('CONTOH0001', 'Toko Satu', 'Rp 85.000'),
    ...parcel('CONTOH0002', 'Toko Dua', 'Rp 20.000'),
    'Estimasi Tiba: 30 Desember 2026',
  ])
  expect(items.map(({ number, title, day }) => [number, title, day])).toEqual([
    ['CONTOH0001', 'Toko Satu', null],
    ['CONTOH0002', 'Toko Dua', '2026-12-30'],
  ])
})

test.each([
  ['Pesanan #CONTOH0001 Telah Dikirim', 'Pesananmu sedang di jalan.', 'open'],
  [
    'Pesanan #CONTOH0001 Telah Dikirim',
    'Pesananmu telah tiba di alamatmu pada 28/12/2026.',
    'done',
  ],
  ['Sudahkah Kamu Menerima Pesanan #CONTOH0001?', 'Konfirmasi ya.', 'done'],
  ['Pesanan #CONTOH0001 Telah Dibatalkan', 'Sayang sekali.', 'cancelled'],
])('"%s" with "%s" is %s', async (subject, line, state) => {
  const { items } = await readFrom(SHOP, subject, [line])
  expect(items).toMatchObject([{ number: 'CONTOH0001', state }])
})

test.each([
  ['Pengembalian barang #CONTOH0001 dikirim', ['No. Pesanan: #CONTOH0001']],
  ['Gratis ongkir untuk kamu', ['Belanja sekarang']],
  ['Perangkat baru dikonfirmasi', ['Kamu masuk dari perangkat baru.']],
])('"%s" is not a parcel on its way', async (subject, lines) => {
  expect((await readFrom(SHOP, subject, lines)).items).toEqual([])
})

test('a food receipt keeps the shop and the dishes, a ride keeps nothing', async () => {
  const food = await readFrom('makan@antar.example', 'Struk pesananmu', [
    'Pesanan ID',
    'A-CONTOH',
    'Pesanan Dari:',
    'Warung Contoh',
    'Jumlah:',
    '2x nasi contoh',
    'Rp 70000',
    '1x es contoh',
    'Rp 10000',
    'Subtotal',
    'Rp 80000',
    'Anda membayar',
    'Rp 60.500,00',
  ])
  expect(food).toEqual({
    items: [],
    food: {
      shop: 'Warung Contoh',
      dishes: ['nasi contoh', 'es contoh'],
      total: 60_500,
    },
  })
  const ride = await readFrom('makan@antar.example', 'Struk perjalananmu', [
    'Booking ID',
    'A-LAIN',
    'Anda membayar',
    'Rp 20.000',
  ])
  expect(ride.food).toBeNull()
})
