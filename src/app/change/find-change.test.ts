import { expect, test } from 'vitest'
import { readChange } from '@/features/capture/read-change'
import { toChange } from './find-change'
import { toChangeable } from './records'
import { dinner, errand, fact, reminder, thingToBuy } from './sample-records'

const NOW = new Date('2026-12-30T14:00:00')
const TODAY = '2026-12-30'
const TOMORROW = '2026-12-31'

const visit = reminder('visit', 'Kontrol dokter', TOMORROW, '09:00')
const club = reminder('club', 'Arisan', TOMORROW, '16:00')
const neighbours = reminder('other', 'Arisan RT', '2027-01-03', '19:00')
const records = toChangeable(
  {
    reminders: [
      visit,
      club,
      neighbours,
      reminder('trash', 'Buang sampah', '2026-12-28', '06:00', 'mingguan'),
    ],
    meals: [dinner('soup', 'Sop buntut', TODAY), dinner('satay', 'Sate ayam', TOMORROW)],
    errands: [errand('water', 'Beli galon'), errand('tax', 'Urus pajak', TOMORROW)],
    facts: [
      fact('cooler', 'Servis AC', { due_on: '2027-01-02' }),
      fact('papers', 'STNK mobil', {
        kind: 'document',
        due_on: '2027-01-20',
        repeat_months: 12,
      }),
    ],
    shopping: [thingToBuy('eggs', 'Telur'), thingToBuy('menu:cabai', 'Cabai', true)],
  },
  TODAY,
)

function change(words: string) {
  const wish = readChange(words, TODAY)
  if (!wish) throw new Error('not read')
  return toChange(wish, { records, now: NOW, personId: 'first' })
}

function only(words: string) {
  const found = change(words)
  if (!found || typeof found === 'string') throw new Error(String(found))
  expect(found.choices).toHaveLength(1)
  return found.choices[0]
}

const start = (day: string, time: string) => new Date(`${day}T${time}:00`).toISOString()

test('a new day keeps the hour', () => {
  expect(only('geser dokter ke Jumat')).toMatchObject({
    title: 'Kontrol dokter',
    was: 'Besok, jam 09.00',
    becomes: 'Jumat, 1 Jan, jam 09.00',
    note: null,
    rows: [
      {
        table: 'reminders',
        before: { start_at: start(TOMORROW, '09:00') },
        after: { start_at: start('2027-01-01', '09:00') },
      },
    ],
  })
})

test('an hour that can mean two things stays close to the old one', () => {
  expect(only('dokter jadi jam 11')?.becomes).toBe('Besok, jam 11.00')
  expect(only('arisan rt jadi jam 8')?.becomes).toBe('Minggu, 3 Jan, jam 20.00')
  expect(only('dokter jadi jam 1')?.becomes).toBe('Besok, jam 13.00')
})

test('a shift counts from the old time', () => {
  expect(only('undur dokter seminggu')?.becomes).toBe('Kamis, 7 Jan, jam 09.00')
  expect(only('majuin dokter 30 menit')?.becomes).toBe('Besok, jam 08.30')
})

test('the exact name wins over a longer one', () => {
  expect(only('batalin arisan')).toMatchObject({
    title: 'Arisan',
    rows: [{ after: { is_active: false } }],
  })
})

test('several records are asked about', () => {
  const office = reminder('office', 'Arisan kantor', TOMORROW, '12:00')
  const clubs = toChangeable({ reminders: [neighbours, office] }, TODAY)
  const wish = readChange('batalin arisan', TODAY)
  const found = wish && toChange(wish, { records: clubs, now: NOW, personId: 'first' })
  expect(found).toMatchObject({ done: null, choices: [{}, {}] })
})

test('a repeating reminder says that it changes for good', () => {
  expect(only('geser buang sampah ke Selasa')).toMatchObject({
    was: 'Tiap Senin, jam 06.00',
    becomes: 'Tiap Selasa, jam 06.00',
    note: 'Berlaku seterusnya, bukan sekali ini aja.',
  })
})

test('two menus trade places', () => {
  expect(only('pindahin sop buntut ke besok')).toMatchObject({
    becomes: 'Besok, makan malam',
    note: 'Tukeran sama Sate ayam.',
    rows: [
      { id: 'soup', after: { menu_description: 'Sate ayam' } },
      { id: 'satay', after: { menu_description: 'Sop buntut' } },
    ],
  })
})

test('a menu gets another name', () => {
  expect(only('ganti menu malam ini jadi soto')).toMatchObject({
    was: 'Sop buntut',
    becomes: 'soto',
    rows: [{ after: { menu_description: 'soto', recipe_id: null } }],
  })
})

test('something from the shopping list is ticked, also when the menu put it there', () => {
  expect(only('telur udah dibeli')?.rows).toEqual([
    {
      table: 'shopping_items',
      id: 'eggs',
      before: { is_done: false },
      after: { is_done: true },
    },
  ])
  expect(only('cabai udah dibeli')?.rows).toMatchObject([
    { before: null, after: { title: 'Cabai', is_done: true } },
  ])
})

test('a time that has passed and an unknown name change nothing', () => {
  expect(change('geser dokter ke hari ini')).toBe(
    'Waktunya sudah lewat. Pilih yang masih nanti.',
  )
  expect(change('dokter jadi besok')).toBe('Kontrol dokter emang udah di waktu itu.')
  expect(change('batalin futsal')).toBeNull()
})

test('an errand is finished, moved, and gets an hour', () => {
  expect(only('galon udah dibeli')).toMatchObject({
    was: 'Kapan aja',
    becomes: 'Udah beres',
    rows: [{ table: 'errands', id: 'water', after: { done_by: 'first' } }],
  })
  expect(only('geser urus pajak ke Jumat')?.becomes).toBe('Jumat, 1 Jan')
  expect(only('beli galon jadi jam 5 sore')?.rows).toMatchObject([
    { before: { due_on: null }, after: { due_on: TODAY, due_time: '17:00' } },
  ])
})

test('a service counts on from today, a paper from its own date', () => {
  expect(only('servis ac udah beres')).toMatchObject({
    becomes: 'Terakhir hari ini. Lagi Selasa, 30 Mar',
    rows: [
      {
        table: 'household_facts',
        before: { due_on: '2027-01-02', last_done_on: null },
        after: { due_on: '2027-03-30', last_done_on: TODAY },
      },
    ],
  })
  expect(only('stnk mobil udah beres')?.rows[0]?.after).toEqual({
    due_on: '2028-01-20',
    last_done_on: TODAY,
  })
})
