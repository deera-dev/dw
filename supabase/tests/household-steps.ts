import { beforeEach } from 'vitest'
import { arrive, newest, openMailDatabase } from './bank-mail-steps'
import { db } from './money-plan-steps'

export const at = (minutes: number) =>
  new Date(Date.now() - 86_400_000 + minutes * 60_000).toISOString()

type Mail = {
  bank: string
  mailbox?: string
  to?: string | null
  from?: string | null
  amount: number
  minute?: number
}

export async function mail({
  bank,
  mailbox = 'first',
  to,
  from,
  amount,
  minute = 0,
}: Mail) {
  await arrive(
    {
      bank,
      direction: from === undefined ? 'out' : 'in',
      merchant: from === undefined ? to : from,
      amount,
      occurred_at: at(minute),
    },
    mailbox,
  )
  return newest()
}

export type Totals = { spent: number; received: number }

export const totals = () =>
  db.value<Totals>(
    `select jsonb_build_object(
       'spent', coalesce(sum(amount) filter (where type = 'pengeluaran'), 0),
       'received', coalesce(sum(amount) filter (where type = 'pemasukan'), 0)
     ) from transactions`,
  )

export const moves = () =>
  db.value<string[]>(
    `select coalesce(jsonb_agg(
       a.name || ' > ' || b.name || ' ' || tr.amount
       order by tr.amount
     ), '[]')
     from account_transfers tr
     join accounts a on a.id = tr.from_account_id
     join accounts b on b.id = tr.to_account_id`,
  )

export const balances = () =>
  db.value<Record<string, number>>(
    `select jsonb_object_agg(a.name,
       a.initial_balance
       + coalesce((select sum(case type when 'pemasukan' then amount else -amount end)
           from transactions where account_id = a.id), 0)
       + coalesce((select sum(case when to_account_id = a.id then amount else -amount end)
           from account_transfers where a.id in (from_account_id, to_account_id)), 0))
     from accounts a`,
  )

export const waiting = () =>
  db.value<number>(
    "select count(*)::int from money_entries where reason like 'possible%'",
  )

export async function addAccounts(...names: string[]) {
  await db.run('reset role')
  await db.run('delete from accounts')
  for (const name of names) {
    await db.run(
      `insert into accounts (name, type, created_by)
       select $1, 'bank', id from profiles order by id limit 1`,
      [name],
    )
  }
}

export async function knowTheirNames() {
  await db.run('reset role')
  await db.run(
    `insert into known_parties (match_key, is_own)
     values ('denny contoh satu', true), ('wulan dewi contoh', true)`,
  )
}

async function knowTheBoxes(bank: string) {
  for (const [mailbox, account] of [
    ['first', bank],
    ['second', `${bank} Wulan`],
  ]) {
    await db.run(
      `insert into mail_origins (bank, mailbox, account_id, person_id)
       select $1, encode(sha256(convert_to($2, 'UTF8')), 'hex'), a.id, a.created_by
       from accounts a where a.name = $3`,
      [bank, mailbox, account],
    )
  }
}

export function openHousehold(sharedBank: string, ...accounts: string[]) {
  openMailDatabase()
  beforeEach(async () => {
    await addAccounts(sharedBank, `${sharedBank} Wulan`, ...accounts)
    await knowTheBoxes(sharedBank)
    await knowTheirNames()
  })
}
