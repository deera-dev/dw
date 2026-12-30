import { expect, test } from 'vitest'
import { readFact } from './read-fact'

const TODAY = '2026-03-10'
const people = [
  { id: 'first', name: 'Denny', isMe: true },
  { id: 'second', name: 'Wulan', isMe: false },
]
const read = (text: string) => readFact(text, TODAY, people)

test.each([
  ['ukuran sepatu wulan 38', 'Ukuran sepatu Wulan', '38'],
  ['celana denny ukuran xl', 'Ukuran celana Denny', 'XL'],
])('%s is a size', (text, title, detail) => {
  expect(read(text)).toMatchObject({ factKind: 'size', title, detail })
})

test.each([
  ['stnk motor habis 5 maret 2027', 'STNK motor', '2027-03-05', 12, 30],
  ['sim denny berlaku sampai 12/8/2029', 'SIM Denny', '2029-08-12', 60, 30],
  ['paspor wulan habisnya 1 jan', 'Paspor Wulan', '2027-01-01', 120, 210],
])('%s is a document', (text, title, dueOn, repeatMonths, remindDays) => {
  const factKind = 'document'
  expect(read(text)).toMatchObject({ factKind, title, dueOn, repeatMonths, remindDays })
})

test.each([
  ['terakhir servis ac 5 des', 'Servis AC', '2025-12-05', '2026-03-05'],
  ['udah servis motor kemarin', 'Servis motor', '2026-03-09', '2026-06-09'],
  ['servis mobil terakhir 2 minggu lalu', 'Servis mobil', '2026-02-24', '2026-08-24'],
  ['udah cuci ac kemarin', 'Cuci AC', '2026-03-09', '2026-06-09'],
  ['baru ganti oli hari ini', 'Ganti oli', '2026-03-10', '2026-06-10'],
])('%s is a service', (text, title, lastDoneOn, dueOn) => {
  expect(read(text)).toMatchObject({ factKind: 'service', title, lastDoneOn, dueOn })
})

test('a vaccination never gets a date nobody gave', () => {
  expect(read('vaksin joji terakhir 3 maret 2026')).toMatchObject({
    factKind: 'vaccination',
    lastDoneOn: '2026-03-03',
    dueOn: null,
  })
  expect(read('vaksin joji lagi 3 maret 2027')).toMatchObject({ dueOn: '2027-03-03' })
})

test('what someone likes is kept with the name', () => {
  expect(read('wulan ga suka pedas')).toMatchObject({
    factKind: 'preference',
    title: 'Wulan nggak suka pedas',
  })
  expect(read('aku suka kopi susu')?.title).toBe('Denny suka kopi susu')
})

test.each([
  'wulan suka lupa bawa kunci',
  'budi suka mangga',
  'stnk motor habis maret 2027',
  'susu habis 5 maret',
  'servis motor 350rb',
  'udah servis motor',
  'udah servis motor hari ini 350rb',
  'udah ganti oli tadi 150 ribu',
  'udah cuci baju hari ini',
  'baru ganti baju tadi',
  'paspor wulan habis 31 februari 2027',
  'beli celana ukuran l',
  'ukuran kamar 3x4',
])('%s is not read as a fact', (text) => {
  expect(read(text)).toBeNull()
})
