import { expect, test } from 'vitest'
import { type ChangeWish, readChange } from './read-change'
import { CLEAR_NOTES } from './sample-notes'

const TODAY = '2026-12-30'
const TOMORROW = '2026-12-31'
const FRIDAY = '2027-01-01'

const plain: ChangeWish = {
  action: 'change',
  what: '',
  kind: null,
  meal: null,
  onDay: null,
  toDate: null,
  toTime: null,
  otherTime: null,
  shift: null,
  toTitle: null,
}

const clear: [string, Partial<ChangeWish>][] = [
  ['geser dokter ke Jumat', { what: 'dokter', toDate: FRIDAY }],
  [
    'Tolong geser kontrol ke Jumat jam 10',
    { what: 'kontrol', toDate: FRIDAY, toTime: '10:00', otherTime: '22:00' },
  ],
  ['pindahin arisan besok ke Jumat', { what: 'arisan', onDay: TOMORROW, toDate: FRIDAY }],
  ['arisan jadinya jam 4 sore', { what: 'arisan', toTime: '16:00' }],
  ['kontrol diundur ke tanggal 5', { what: 'kontrol', toDate: '2027-01-05' }],
  ['undur servis motor seminggu', { what: 'servis motor', shift: { days: 7 } }],
  ['geser arisan ke minggu depan', { what: 'arisan', shift: { days: 7 } }],
  ['majuin arisan 30 menit', { what: 'arisan', shift: { minutes: -30 } }],
  ['batalin arisan besok', { action: 'cancel', what: 'arisan', onDay: TOMORROW }],
  ['arisan nggak jadi', { action: 'cancel', what: 'arisan' }],
  [
    'hapus pengingat buang sampah',
    { action: 'cancel', what: 'buang sampah', kind: 'reminder' },
  ],
  [
    'hapus telur dari daftar belanja',
    { action: 'cancel', what: 'telur', kind: 'shopping' },
  ],
  ['telur udah dibeli', { action: 'done', what: 'telur' }],
  ['titipan galon udah beres', { action: 'done', what: 'galon', kind: 'errand' }],
  ['batalin liburan ke Bandung', { action: 'cancel', what: 'bandung', kind: 'trip' }],
  [
    'ganti menu malam ini jadi soto ayam',
    { kind: 'meal', meal: 'malam', onDay: TODAY, toTitle: 'soto ayam' },
  ],
  [
    'ganti sarapan besok jadi bubur',
    { kind: 'meal', meal: 'sarapan', onDay: TOMORROW, toTitle: 'bubur' },
  ],
  [
    'batalin menu malam besok',
    { action: 'cancel', kind: 'meal', meal: 'malam', onDay: TOMORROW },
  ],
]

test.each(clear)('%s', (words, wish) => {
  expect(readChange(words, TODAY)).toEqual({ ...plain, ...wish })
})

test.each([
  'hapus transaksi bensin 100 ribu',
  'pindah 200 ribu dari BCA ke blu',
  'pindah 200 ribu dari jajan ke makan',
  'ubah berat jadi 60',
  'hapus semuanya',
  'geser dokter',
  'geser dokter ke Jumat depan',
  'geser buang sampah ke tiap Senin',
  'ganti oli 150 ribu',
  'batalin',
  'minum obat jam 8',
  'kapan dokter jadinya?',
  'ingetin kontrol Jumat jam 9',
])('%s is left to Claude', (words) => {
  expect(readChange(words, TODAY)).toBeNull()
})

test('nothing that the notes reader understands is taken for a change', () => {
  const taken = CLEAR_NOTES.map(([words]) => words).filter((words) =>
    readChange(words, TODAY),
  )
  expect(taken).toEqual([])
})
