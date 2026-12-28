import { beforeEach } from 'vitest'
import { DENNY } from './database'
import { BANK, openEntryDatabase, WALLET } from './money-entry-steps'
import { db } from './money-plan-steps'

export type Entry = {
  id: string
  status: string
  reason: string | null
  category: string | null
  account_id: string | null
  is_category_guessed: boolean
}

let key = ''
let mails = 0
let last = ''

const digest = (text: string) =>
  db.value<string>("select encode(sha256(convert_to($1, 'UTF8')), 'hex')", [text])

export async function arrive(
  patch: Record<string, unknown> = {},
  mailbox = 'first',
  own = key,
) {
  mails += 1
  const mail = {
    bank: 'Bank Contoh',
    mailbox: await digest(mailbox),
    message: await digest(`mail-${mails}`),
    direction: 'out',
    amount: 50_000,
    merchant: 'TOKO CONTOH 12',
    is_cash: false,
    occurred_at: new Date().toISOString(),
    ...patch,
  }
  last = mail.message
  await db.run('reset role')
  await db.run('set local role anon')
  await db.run('select record_bank_mail($1, $2)', [own, JSON.stringify(mail)])
  await db.as(DENNY)
  return mail
}

export const newest = () =>
  db.value<Entry>('select to_jsonb(e) from money_entries e where source_key = $1', [last])

export async function knowTheAccounts() {
  await db.run('reset role')
  for (const [mailbox, account] of [
    ['first', BANK],
    ['second', WALLET],
  ] as const) {
    await db.run(
      "insert into mail_origins (bank, mailbox, account_id, person_id) values ('Bank Contoh', $1, $2, $3)",
      [await digest(mailbox), account, DENNY],
    )
  }
  await db.as(DENNY)
}

export function openMailDatabase(olderSchemas: string[] = []) {
  openEntryDatabase(olderSchemas)
  beforeEach(async () => {
    await db.run('reset role')
    key = await db.value<string>('select renew_mail_key()')
    await db.as(DENNY)
  })
}
