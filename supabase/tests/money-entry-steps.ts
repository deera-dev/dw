import { beforeEach } from 'vitest'
import { DENNY } from './database'
import { db, openTestDatabase } from './money-plan-steps'

export type Answer = {
  entry_id: string
  status: string
  reason: string | null
  transaction_id: string | null
  category: string | null
  pocket_id: string | null
}

type Saved = { type: string; category: string; amount: number }

export const BANK = '00000000-0000-4000-8000-0000000000a1'
export const WALLET = '00000000-0000-4000-8000-0000000000a2'

let keys = 0

export function openEntryDatabase(olderSchemas: string[] = []) {
  openTestDatabase(olderSchemas)
  beforeEach(async () => {
    await db.run(
      `insert into accounts (id, name, type, created_by)
       values ($1, 'Bank', 'bank', $3), ($2, 'Dompet', 'lainnya', $3)`,
      [BANK, WALLET, DENNY],
    )
  })
}

export function send(patch: Record<string, unknown> = {}) {
  keys += 1
  const entry = {
    source: 'email',
    source_key: `key-${keys}`,
    direction: 'out',
    amount: 50_000,
    account_id: BANK,
    occurred_at: '2026-12-10T10:00:00+07:00',
    ...patch,
  }
  return db.value<Answer>('select record_money_entry($1)', [JSON.stringify(entry)])
}

export function review(
  entry: Answer,
  action: string,
  answers: { category?: string; account?: string; remember?: boolean } = {},
) {
  return db.value<Answer>('select review_money_entry($1, $2, $3, $4, $5)', [
    entry.entry_id,
    action,
    answers.category ?? null,
    answers.account ?? null,
    answers.remember ?? false,
  ])
}

export async function typeByHand(category: string, amount: number, account = BANK) {
  return db.value<string>(
    `insert into transactions
       (type, amount, category, account_id, recorded_by, transaction_date)
     values ('pengeluaran', $1, $2, $3, $4, '2026-12-10') returning id`,
    [amount, category, account, DENNY],
  )
}

export async function saved(): Promise<Saved[]> {
  const rows = await db.value<Saved[] | null>(
    `select jsonb_agg(jsonb_build_object(
       'type', type, 'category', category, 'amount', amount
     ) order by created_at, amount desc) from transactions`,
  )
  return rows ?? []
}

export const transfers = () =>
  db.value<unknown>(
    `select jsonb_agg(jsonb_build_object(
       'from', from_account_id, 'to', to_account_id, 'amount', amount
     )) from account_transfers`,
  )
