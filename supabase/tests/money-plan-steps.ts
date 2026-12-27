import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { DENNY, openDatabase, type TestDatabase } from './database'

type Pocket = Record<string, unknown> & { name: string; available: number }
export type Plan = Record<string, unknown> & { unassigned: number; pockets: Pocket[] }

export let db: TestDatabase

export function openTestDatabase(olderSchemas: string[] = []) {
  beforeAll(async () => {
    db = await openDatabase(olderSchemas)
  })
  beforeEach(async () => {
    await db.run('begin')
    await db.as(DENNY)
  })
  afterEach(() => db.run('rollback'))
  afterAll(() => db.close())
}
export async function start({ day = 1, opening = 0, firstMonth = '2026-11-01' } = {}) {
  await db.run(
    'insert into budget_settings (month_start_day, first_month, opening_amount) values ($1, $2, $3)',
    [day, firstMonth, opening],
  )
}

export function addPocket(name: string, patch: Record<string, unknown> = {}) {
  const pocket = { kind: 'spending', owner: null, leftover: 'return', ...patch }
  return db.value<string>('select save_pocket(null, $1, $2, $3, $4, $5, $6, $7)', [
    name,
    pocket.kind,
    pocket.owner,
    pocket.leftover,
    patch.dueDay ?? null,
    patch.target ?? null,
    patch.categories ?? [name],
  ])
}

export function allocate(month: string, amounts: Record<string, number>) {
  return db.run('select save_allocations($1, $2)', [month, JSON.stringify(amounts)])
}

export async function record(
  date: string,
  category: string,
  amount: number,
  person = DENNY,
) {
  await db.as(person)
  await db.run(
    `insert into transactions (type, amount, category, recorded_by, transaction_date)
     values ($1, $2, $3, $4, $5)`,
    [category === 'Gaji' ? 'pemasukan' : 'pengeluaran', amount, category, person, date],
  )
  await db.as(DENNY)
}

export const plan = (month: string) => db.value<Plan>('select money_plan($1)', [month])

export const pocketIn = (from: Plan, name: string) =>
  from.pockets.find((pocket) => pocket.name === name)
