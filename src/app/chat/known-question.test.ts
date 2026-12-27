import { expect, test } from 'vitest'
import { type KnownQuestion, readKnownQuestion } from './known-question'

const known: [string, KnownQuestion][] = [
  ['Sisa uang jajan berapa?', { kind: 'left', pocket: 'jajan' }],
  ['berapa sisa pos makan bulan ini', { kind: 'left', pocket: 'makan' }],
  ['Besok ada jadwal apa?', { kind: 'schedule', daysAhead: 1 }],
  ['jadwal hari ini apa aja dong', { kind: 'schedule', daysAhead: 0 }],
  ['Minggu ini boros di mana?', { kind: 'waste', period: 'week' }],
  ['bulan ini udah habis berapa ya', { kind: 'spent', period: 'month' }],
  ['Tagihan apa yang belum dibayar?', { kind: 'bills' }],
  ['Kapan terakhir isi bensin?', { kind: 'last', words: 'bensin' }],
  ['Apa aja yang harus dibeli?', { kind: 'shopping' }],
  ['Saldo berapa?', { kind: 'balance', account: null }],
  ['Kamu bisa apa?', { kind: 'features' }],
  ['Joji, bisa ngapain aja sih', { kind: 'features' }],
  ['DW ada fitur apa aja?', { kind: 'features' }],
  ['saldo BCA berapa', { kind: 'balance', account: 'bca' }],
]

test.each(known)('%s is known', (question, expected) => {
  expect(readKnownQuestion(question)).toEqual(expected)
})

test.each([
  'besok ada jadwal apa sama makan apa?',
  'minggu lalu boros di mana?',
  'kapan terakhir Wulan ke dokter?',
  'kenapa bulan ini habis banyak?',
  'tagihan listrik biasanya berapa?',
  'tadi ketemu teman lama',
])('%s is not', (question) => expect(readKnownQuestion(question)).toBeNull())
