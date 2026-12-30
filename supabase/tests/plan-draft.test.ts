import { expect, test } from 'vitest'
import { DENNY } from './database'
import { addPocket, allocate, db, openTestDatabase, start } from './money-plan-steps'

openTestDatabase(['daily-schema.sql'])

type Pocket = {
  pocketId: string | null
  name: string
  kind: string
  categories: string[]
  dueDay: number | null
  amount: number
  usual: number
}
type Draft = Record<string, unknown> & { left: number; months: number; pockets: Pocket[] }

const TODAY = '2026-12-10'
const draft = (today = TODAY) => db.value<Draft>('select draft_money_plan($1)', [today])

const row = (day: string, category: string, amount: number, type = 'pengeluaran') =>
  db.run(
    `insert into transactions (type, amount, category, recorded_by, transaction_date)
     values ($1, $2, $3, auth.uid(), $4)`,
    [type, amount, category, day],
  )

async function monthly(category: string, day: string, amounts: number[]) {
  for (const [index, amount] of amounts.entries()) {
    await row(`2026-${String(11 - index).padStart(2, '0')}-${day}`, category, amount)
  }
}

const account = (balance: number, patch: { type?: string; known?: boolean } = {}) =>
  db.run(
    `insert into accounts (name, type, initial_balance, created_by, is_balance_known)
     values ('Rekening', $1, $2, $3, $4)`,
    [patch.type ?? 'bank', balance, DENNY, patch.known ?? true],
  )

async function history() {
  await monthly('Internet', '05', [375_000, 370_000, 375_000])
  await monthly('Belanja', '03', [900_000, 700_000, 800_000])
  await monthly('Belanja', '20', [400_000, 500_000, 450_000])
  await row('2026-12-02', 'Belanja', 200_000)
  await row('2026-12-04', 'Hadiah', 150_000)
  await row('2026-09-01', 'Hadiah', 10_000)
}

test('drafts bills with their day and the rest from the usual month', async () => {
  await account(5_000_000)
  await history()
  const answer = await draft()
  expect(answer).toMatchObject({
    status: 'ready',
    months: 3,
    startDay: 1,
    month: '2026-12',
  })
  expect(answer.pockets).toMatchObject([
    { name: 'Internet', kind: 'bill', dueDay: 5, amount: 375_000 },
    { name: 'Belanja', kind: 'spending', dueDay: null, amount: 1_250_000 },
    { name: 'Hadiah', kind: 'spending', amount: 150_000, usual: 0 },
  ])
  expect(answer.left).toBe(5_000_000 + 350_000 - 375_000 - 1_250_000 - 150_000)
})

test('a payment that changes a lot, comes twice or has no category is no bill', async () => {
  await account(5_000_000)
  await monthly('Listrik', '05', [200_000, 600_000])
  await monthly('Air', '07', [90_000, 90_000])
  await row('2026-11-21', 'Air', 90_000)
  await monthly('Lainnya', '05', [90_000, 90_000])
  await row('2026-10-01', 'Parkir', 5_000)
  await row('2026-10-02', 'Belum dipilih', 5_000)
  const { pockets } = await draft()
  expect(pockets.map(({ kind }) => kind)).toEqual([
    'spending',
    'spending',
    'spending',
    'spending',
  ])
})

test('many small categories share one pocket', async () => {
  await account(50_000_000)
  for (let index = 0; index < 12; index += 1) {
    await row('2026-11-03', `Kategori ${index}`, 100_000 * (index + 1))
    await row('2026-11-09', `Kategori ${index}`, 100_000)
  }
  const { pockets } = await draft()
  expect(pockets).toHaveLength(8)
  expect(pockets.at(-1)).toMatchObject({ name: 'Lainnya' })
  expect(pockets.at(-1)?.categories).toHaveLength(5)
})

test('names what is missing instead of guessing', async () => {
  expect(await draft()).toMatchObject({ status: 'waiting', readyOn: null })
  await row('2026-12-08', 'Belanja', 50_000)
  expect(await draft()).toMatchObject({ status: 'waiting', readyOn: '2027-02-01' })
  await row('2026-12-03', 'Belanja', 50_000)
  expect(await draft()).toMatchObject({ readyOn: '2027-01-01' })
  await row('2026-11-01', 'Belanja', 50_000)
  expect(await draft()).toMatchObject({ status: 'needs_balance', withoutBalance: [] })
  await account(0, { known: false })
  expect(await draft()).toMatchObject({
    status: 'needs_balance',
    withoutBalance: ['Rekening'],
  })
})

test('an account below zero has a balance that was never filled in', async () => {
  await account(9_000_000)
  await history()
  await db.run(
    `insert into accounts (name, type, created_by) values ('Bank kosong', 'bank', $1)`,
    [DENNY],
  )
  await db.run(
    "update transactions set account_id = (select id from accounts where name = 'Bank kosong')",
  )
  expect(await draft()).toMatchObject({
    status: 'needs_balance',
    withoutBalance: ['Bank kosong'],
  })
})

test('savings are not divided, and too little money is said as such', async () => {
  await account(9_000_000, { type: 'tabungan' })
  await account(100_000)
  await history()
  expect(await draft()).toMatchObject({ status: 'short', moneyNow: 100_000 })
})

test('a new month keeps the amounts they chose and adds what has no pocket', async () => {
  await history()
  await start({ firstMonth: '2026-11-01', opening: 6_000_000 })
  const shopping = await addPocket('Belanja')
  const savings = await addPocket('Dana darurat', { kind: 'goal', leftover: 'carry' })
  await addPocket('Kosong')
  await allocate('2026-11-01', { [shopping]: 1_000_000, [savings]: 500_000 })
  const { pockets, months } = await draft()
  expect(months).toBe(3)
  expect(pockets.slice(0, 2)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        pocketId: shopping,
        amount: 1_000_000,
        usual: 1_250_000,
      }),
      expect.objectContaining({ pocketId: savings, amount: 500_000, usual: 0 }),
    ]),
  )
  expect(pockets.slice(2)).toMatchObject([
    { pocketId: null, name: 'Internet', kind: 'bill' },
    { pocketId: null, name: 'Hadiah' },
  ])
  await allocate('2026-12-01', { [shopping]: 1 })
  expect(await draft()).toEqual({ status: 'divided', month: '2026-12' })
})

test('the month starts on a steady payday, else on the first', async () => {
  const startDay = () => db.value('select usual_start_day()')
  expect(await startDay()).toBe(1)
  await row('2026-10-25', 'Gaji', 9_000_000, 'pemasukan')
  await row('2026-11-02', 'Bunga', 1_000, 'pemasukan')
  expect(await startDay()).toBe(1)
  await row('2026-11-26', 'Gaji', 9_000_000, 'pemasukan')
  expect(await startDay()).toBe(25)
  expect(
    await db.value("select json_agg(p) from complete_periods('2026-12-10', 25) p"),
  ).toEqual([{ back: 1, starts_on: '2026-10-25', ends_on: '2026-11-24' }])
})
