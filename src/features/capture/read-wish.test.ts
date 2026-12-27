import { expect, test } from 'vitest'
import { readWish } from './read-wish'

test.each([
  ['mau beli sepatu lari 480 ribu', 'Sepatu lari', 480_000],
  ['Boleh beli kursi makan 1,85 juta?', 'Kursi makan', 1_850_000],
  ['pengen beli 2 bantal harganya 150rb', '2 bantal', 150_000],
  ['boleh ga beli tas Rp300.000 ya?', 'Tas', 300_000],
  ['kita mau makan di luar 250 ribu?', 'Makan di luar', 250_000],
])('"%s" asks about a purchase', (note, name, price) => {
  expect(readWish(note)).toEqual({ name, price })
})

test.each([
  'bensin 100 ribu',
  'beli sepatu 480 ribu',
  'mau beli sepatu',
  'mau ke dokter besok jam 9',
  'mau beli sepatu 480 ribu dan tas 300 ribu',
  'mau bayar arisan 200 ribu',
])('"%s" stays a note', (note) => {
  expect(readWish(note)).toBeNull()
})
