import { randomUUID } from 'node:crypto'
import { beforeEach } from 'vitest'
import { DENNY, WULAN } from './database'
import {
  addPocket,
  allocate,
  db,
  openTestDatabase,
  record,
  start,
} from './money-plan-steps'

type Source = { pocketId: string | null; name: string | null; left: number }

export type Advice = {
  verdict: 'yes' | 'wait' | 'no' | 'unknown'
  reason: string | null
  room: number
  left: number
  held: { category: string; amount: number }[]
  readyOn: string | null
  leftAfterReady: number | null
  savedOn: string | null
  needsAgreement: boolean
  sources: Source[]
}

export type Todo = Record<string, unknown> & { type: string }

export const TODAY = '2027-01-14'
export const CASH = '00000000-0000-4000-8000-0000000000b1'

export const pockets: Record<string, string> = {}

const PAST_MONTHS = ['2026-10', '2026-11', '2026-12']

async function liveOneMonth(month: string) {
  await record(`${month}-01`, 'Gaji', 10_000_000)
  await record(`${month}-03`, 'Sewa', 2_500_000)
  await record(`${month}-05`, 'Belanja', 1_000_000)
  await record(`${month}-06`, 'Makan di luar', 250_000)
  await record(`${month}-08`, 'Jajan', 1_000_000)
  await record(`${month}-20`, 'Belanja', 1_250_000)
  for (const day of [16, 18, 21, 24, 27]) {
    await record(`${month}-${day}`, 'Makan di luar', 60_000)
  }
  await record(`${month}-28`, 'Liburan', 100_000)
}

export function openHousehold() {
  openTestDatabase()
  beforeEach(async () => {
    await db.run(
      "insert into accounts (id, name, type, created_by) values ($1, 'Tunai', 'cash', $2)",
      [CASH, DENNY],
    )
  })
}

export async function settle({ months = PAST_MONTHS } = {}) {
  for (const month of months) await liveOneMonth(month)
  await start({ firstMonth: '2027-01-01' })
  await record('2027-01-01', 'Gaji', 10_000_000)
  Object.assign(pockets, {
    rent: await addPocket('Sewa rumah', {
      kind: 'bill',
      dueDay: 5,
      categories: ['Sewa'],
    }),
    internet: await addPocket('Internet', { kind: 'bill', dueDay: 15 }),
    food: await addPocket('Makan', { categories: ['Belanja', 'Makan di luar'] }),
    treats: await addPocket('Jajan'),
    home: await addPocket('Rumah'),
    trip: await addPocket('Liburan', {
      kind: 'goal',
      leftover: 'carry',
      target: 9_000_000,
    }),
  })
  await allocate('2027-01-01', {
    [pockets.rent as string]: 2_500_000,
    [pockets.internet as string]: 375_000,
    [pockets.food as string]: 2_800_000,
    [pockets.treats as string]: 1_000_000,
    [pockets.home as string]: 300_000,
    [pockets.trip as string]: 2_725_000,
  })
  await record('2027-01-04', 'Sewa', 2_500_000)
  await record('2027-01-05', 'Belanja', 1_000_000)
  await record('2027-01-06', 'Makan di luar', 430_000)
  await record('2027-01-08', 'Jajan', 770_000)
}

export const advise = (price: number, category: string, today = TODAY) =>
  db.value<Advice>('select purchase_advice($1, $2, $3)', [price, category, today])

export const todo = (today = TODAY) => db.value<Todo[]>('select money_todo($1)', [today])

export function buy(patch: Record<string, unknown>) {
  const purchase = {
    id: randomUUID(),
    name: 'Contoh',
    account_id: CASH,
    occurred_at: `${TODAY}T10:00:00+07:00`,
    ...patch,
  }
  return db.value<{ id: string; status: string }>('select record_purchase($1, $2)', [
    JSON.stringify(purchase),
    TODAY,
  ])
}

export async function askFor(name: string, price: number, category: string) {
  return db.value<string>(
    `insert into purchases (name, price, category, status)
     values ($1, $2, $3, 'asking') returning id`,
    [name, price, category],
  )
}

export async function answerAsWulan(id: string, agreed: boolean) {
  await db.as(WULAN)
  await db.run('select answer_purchase($1, $2)', [id, agreed])
  await db.as(DENNY)
}
