import { expect, test } from 'vitest'
import { samplePlan, samplePocket } from '../sample-plan'
import { draftMoney, draftReadyOn } from './money-draft'
import { completePeriods, findStartDay, firstCompleteOn, periodAround } from './periods'

const today = '2026-12-10'

const row = (day: string, category: string, amount: number, type = 'pengeluaran') => ({
  type,
  category,
  amount,
  transaction_date: day,
})

const monthly = (category: string, day: string, amounts: number[]) =>
  amounts.map((amount, index) =>
    row(`2026-${String(11 - index).padStart(2, '0')}-${day}`, category, amount),
  )

const history = [
  ...monthly('Internet', '05', [375_000, 370_000, 375_000]),
  ...monthly('Belanja', '03', [900_000, 700_000, 800_000]),
  ...monthly('Belanja', '20', [400_000, 500_000, 450_000]),
  row('2026-12-02', 'Belanja', 200_000),
  row('2026-12-04', 'Hadiah', 150_000),
  row('2026-09-01', 'Hadiah', 10_000),
]

const situation = { plan: null, transactions: history, moneyNow: 5_000_000, today }

test('drafts bills with their day and the rest from the usual month', () => {
  const draft = draftMoney(situation)
  expect(draft?.months).toBe(3)
  expect(draft?.pockets).toMatchObject([
    { name: 'Internet', kind: 'bill', dueDay: 5, amount: 375_000 },
    { name: 'Belanja', kind: 'spending', dueDay: null, amount: 1_250_000 },
    { name: 'Hadiah', kind: 'spending', amount: 150_000, usual: 0 },
  ])
})

test('counts what was already spent this month as part of the amounts', () => {
  const divided = 375_000 + 1_250_000 + 150_000
  expect(draftMoney(situation)?.left).toBe(5_000_000 + 350_000 - divided)
})

test('a payment that changes a lot or comes twice is not a bill', () => {
  const transactions = [
    ...monthly('Listrik', '05', [200_000, 600_000]),
    ...monthly('Air', '07', [90_000, 90_000]),
    row('2026-11-21', 'Air', 90_000),
    row('2026-10-01', 'Parkir', 5_000),
  ]
  const draft = draftMoney({ ...situation, transactions })
  expect(draft?.pockets.map(({ kind }) => kind)).toEqual([
    'spending',
    'spending',
    'spending',
  ])
})

test('what has no clear category is never called a bill', () => {
  const transactions = monthly('Lainnya', '05', [90_000, 90_000, 90_000])
  const draft = draftMoney({ ...situation, transactions })
  expect(draft?.pockets).toMatchObject([{ name: 'Lainnya', kind: 'spending' }])
})

test('many small categories share one pocket', () => {
  const names = Array.from({ length: 12 }, (_, index) => `Kategori ${index}`)
  const transactions = names.flatMap((name, index) => [
    row('2026-11-03', name, 100_000 * (index + 1)),
    row('2026-11-09', name, 100_000),
  ])
  const pockets = draftMoney({ ...situation, transactions })?.pockets ?? []
  expect(pockets).toHaveLength(8)
  expect(pockets.at(-1)).toMatchObject({ name: 'Lainnya' })
  expect(pockets.at(-1)?.categories).toHaveLength(5)
})

test('says from when a draft is possible instead of guessing', () => {
  const transactions = [row('2026-12-08', 'Belanja', 50_000)]
  expect(draftMoney({ ...situation, transactions })).toBeNull()
  expect(draftReadyOn({ ...situation, transactions })).toBe('2027-02-01')
  expect(draftReadyOn({ ...situation, transactions: [] })).toBeNull()
  expect(draftReadyOn(situation)).toBeNull()
  expect(draftMoney({ ...situation, moneyNow: 0 })).toBeNull()
})

test('a new month keeps the amounts they chose and adds what has no pocket', () => {
  const plan = samplePlan({
    isAllocated: false,
    unassigned: 6_000_000,
    pockets: [
      samplePocket('Belanja', { previousAllocated: 1_000_000, spent: 200_000 }),
      samplePocket('Dana darurat', { kind: 'goal', previousAllocated: 500_000 }),
      samplePocket('Kosong'),
    ],
  })
  const draft = draftMoney({ ...situation, plan })
  expect(draft?.pockets).toMatchObject([
    { pocketId: 'Belanja', amount: 1_000_000, usual: 1_250_000 },
    { pocketId: 'Dana darurat', amount: 500_000 },
    { pocketId: null, name: 'Internet', kind: 'bill' },
    { pocketId: null, name: 'Hadiah' },
  ])
  expect(draft?.left).toBe(6_000_000 + 150_000 - 2_025_000)
})

test('a month that is divided is left alone', () => {
  expect(draftMoney({ ...situation, plan: samplePlan() })).toBeNull()
})

test('the month starts on a steady payday, else on the first', () => {
  const pay = (day: string) => row(day, 'Gaji', 9_000_000, 'pemasukan')
  const small = row('2026-11-02', 'Bunga', 1_000, 'pemasukan')
  expect(findStartDay([pay('2026-10-25'), pay('2026-11-26'), small])).toBe(25)
  expect(findStartDay([pay('2026-10-25'), pay('2026-11-10')])).toBe(1)
  expect(findStartDay([pay('2026-11-25')])).toBe(1)
})

test('periods follow the start day and need a full month of records', () => {
  expect(periodAround(today, 25)).toEqual({
    startsOn: '2026-11-25',
    endsOn: '2026-12-24',
  })
  expect(completePeriods(today, 25, '2026-10-05')).toEqual([
    { startsOn: '2026-10-25', endsOn: '2026-11-24' },
  ])
  expect(firstCompleteOn('2026-12-03', 1)).toBe('2027-01-01')
  expect(firstCompleteOn('2026-12-08', 1)).toBe('2027-02-01')
})
