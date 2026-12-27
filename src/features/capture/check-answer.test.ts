import { describe, expect, test } from 'vitest'
import type { NoteItem } from '../../../supabase/functions/file-note/answer.ts'
import { checkAnswer } from './check-answer'

const now = new Date('2026-12-30T14:00:00')

const money = {
  kind: 'money',
  quote: 'makan sama Wulan 150 ribu',
  direction: 'out',
  amount: 150_000,
  label: 'makan sama Wulan',
  account: null,
  date: '2026-12-30',
} as const satisfies NoteItem

const reminder = {
  kind: 'reminder',
  quote: 'ingetin Wulan minum vitamin jam 7 malam',
  title: 'Wulan minum vitamin',
  category: 'obat',
  recurrence: 'sekali',
  date: '2026-12-30',
  time: '19:00',
  otherTime: null,
} as const satisfies NoteItem

const check = (note: string, ...items: NoteItem[]) => checkAnswer(note, { items }, now)

test('several items in one sentence are all kept', () => {
  const note = `${money.quote}, terus ${reminder.quote}.`
  const { entries, leftOver } = check(note, money, reminder)
  expect(entries.map(({ kind }) => kind)).toEqual(['money', 'reminder'])
  expect(entries[0]).toMatchObject({ amount: 150_000, accountName: null })
  expect(leftOver).toBe('')
})

test('a part that was skipped or not placed is left over', () => {
  const note = 'makan sama Wulan 150 ribu, tadi ketemu teman lama, hapus menu besok'
  const unplaced = { kind: 'unplaced', quote: 'hapus menu besok' } as const
  const { entries, leftOver } = check(note, money, unplaced)
  expect(entries).toHaveLength(1)
  expect(leftOver).toContain('hapus menu besok')
  expect(leftOver).toContain('tadi ketemu teman lama')
})

test('an answer about words that are not in the note is refused whole', () => {
  const other = { ...money, quote: 'transfer 150 ribu' }
  expect(check('makan sama Wulan 150 ribu', money, other)).toEqual({
    entries: [],
    leftOver: 'makan sama Wulan 150 ribu',
  })
})

describe('the amount has to be in the sentence', () => {
  const pay = (quote: string, amount: number) =>
    check(quote, { ...money, quote, amount }).entries.length === 1

  test.each([
    ['2 kopi 50 ribu', 50_000],
    ['bakso 27.500', 27_500],
    ['servis motor 1,5 juta', 1_500_000],
    ['parkir goceng', 5_000],
    ['bensin seratus ribu', 100_000],
  ])('%s', (quote, amount) => expect(pay(quote, amount)).toBe(true))

  test.each([
    ['2 kopi 50 ribu', 100_000],
    ['bensin 100', 100_000],
    ['bensin 100 ribu', 1_000_000],
    ['makan mahal banget', 200_000],
    ['bensin 100 ribu', -100_000],
  ])('%s is not %d', (quote, amount) => expect(pay(quote, amount)).toBe(false))
})

const refused: [string, NoteItem][] = [
  ['money of a later day', { ...money, date: '2026-12-31' }],
  ['a day that does not exist', { ...money, date: '2026-11-31' }],
  ['a reminder that has passed', { ...reminder, time: '09:00' }],
  ['an hour that does not exist', { ...reminder, time: '25:00' }],
  ['an empty title', { ...reminder, title: ' ' }],
  ['water of the partner', { kind: 'water', quote: 'x', isPartner: true, glasses: 2 }],
  ['too much water', { kind: 'water', quote: 'x', isPartner: false, glasses: 40 }],
  [
    'a weight that was not said',
    { kind: 'weight', quote: 'berat 71', isPartner: false, kilograms: 70 },
  ],
  [
    'a pressure that is upside down',
    {
      kind: 'pressure',
      quote: 'tensi 76/118',
      isPartner: false,
      systolic: 76,
      diastolic: 118,
      pulse: null,
    },
  ],
  [
    'exercise without an end',
    { kind: 'exercise', quote: 'x', isPartner: false, activity: 'lari', minutes: 0 },
  ],
  [
    'a trip in the past',
    { kind: 'trip', quote: 'x', destination: 'y', date: '2026-01-01' },
  ],
]

test.each(refused)('%s is left over', (_name, item) => {
  expect(check(item.quote, item)).toEqual({ entries: [], leftOver: item.quote })
})
