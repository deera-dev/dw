import { describe, expect, test } from 'vitest'
import { checkItems } from './check-items'
import type { NoteItem } from './note-item'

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
  place: '',
  bring: [],
} as const satisfies NoteItem

const check = (note: string, ...items: NoteItem[]) => checkItems(note, items, now)

test('several items in one sentence are all kept', () => {
  const entries = check(`${money.quote}, terus ${reminder.quote}.`, money, reminder)
  expect(entries.map(({ kind }) => kind)).toEqual(['money', 'reminder'])
  expect(entries[0]).toMatchObject({ amount: 150_000, accountName: null })
})

test('words that are not in the note turn the whole into a plain note', () => {
  const other = { ...money, quote: 'transfer 150 ribu' }
  expect(check('makan sama Wulan 150 ribu', money, other)).toEqual([
    { kind: 'note', body: 'makan sama Wulan 150 ribu' },
  ])
})

describe('the amount has to be in the sentence', () => {
  const pay = (quote: string, amount: number) =>
    check(quote, { ...money, quote, amount })[0]?.kind === 'money'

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

test.each(refused)('%s stays a plain note', (_name, item) => {
  expect(check(item.quote, item)).toEqual([{ kind: 'note', body: item.quote }])
})
