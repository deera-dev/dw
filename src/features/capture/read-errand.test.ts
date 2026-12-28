import { expect, test } from 'vitest'
import { readNote } from './read-note'
import { SAMPLE_ACCOUNTS, SAMPLE_NOW } from './sample-notes'

const people = [
  { id: 'd', name: 'Denny', isMe: true },
  { id: 'w', name: 'Wulan', isMe: false },
]
const read = (words: string) =>
  readNote(words, { now: SAMPLE_NOW, accountNames: SAMPLE_ACCOUNTS, people })

const TODAY = '2026-12-30'
const TOMORROW = '2026-12-31'
const none = { date: null, time: null, otherTime: null }

const clear: [string, object][] = [
  ['titip Wulan beli galon', { title: 'beli galon', assignedTo: 'w', ...none }],
  ['Tolong bilangin istri beli 2 galon', { title: 'beli 2 galon', assignedTo: 'w' }],
  ['titip beli galon ke Wulan', { title: 'beli galon', assignedTo: 'w' }],
  ['Wulan, tolong angkat jemuran', { title: 'angkat jemuran', assignedTo: 'w' }],
  [
    'ingetin Wulan minum vitamin jam 7 malam',
    { title: 'minum vitamin', assignedTo: 'w', date: TODAY, time: '19:00' },
  ],
  [
    'titip Wulan ambil paket besok',
    { title: 'ambil paket', date: TOMORROW, time: null, forName: 'Wulan' },
  ],
  ['aku harus perpanjang SIM', { title: 'perpanjang SIM', assignedTo: 'd' }],
  ['tugas: ganti lampu dapur', { title: 'ganti lampu dapur', assignedTo: null }],
  ['titip siapa aja beli sabun', { title: 'beli sabun', forName: null }],
]

test.each(clear)('%s', (words, errand) => {
  expect(read(words)).toMatchObject([{ kind: 'errand', ...errand }])
})

test.each([
  'titip Wulan 50 ribu',
  'titip salam ke Wulan',
  'ingetin Wulan buang sampah tiap Senin',
  'titip Wulan beli galon kalau habis',
  'aku harus gimana ya jam segini',
  'titip Wulan',
])('%s is left to Claude', (words) => {
  expect(read(words)).toBeNull()
})
