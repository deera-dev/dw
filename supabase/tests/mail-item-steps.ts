import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { DENNY, openDatabase, type TestDatabase } from './database'

export type Item = {
  id: string
  kind: string
  status: string
  label: string
  title: string | null
  period: string | null
  day: string | null
  starts_at: string | null
  amount: number | null
  is_estimated: boolean
  choices: string[] | null
  reminder_id: string | null
}

export type Reminder = {
  title: string
  description: string
  category: string
  start_at: string
  is_urgent: boolean
  is_active: boolean
}

const DAY_MS = 86_400_000

export let db: TestDatabase
let key = ''
let sent = 0

export const digest = (text: string) =>
  db.value<string>("select encode(sha256(convert_to($1, 'UTF8')), 'hex')", [text])

export const dayFromNow = (days: number) =>
  new Date(Date.now() + 7 * 3_600_000 + days * DAY_MS).toISOString().slice(0, 10)

export const monthOf = (day: string) => `${day.slice(0, 7)}-01`

export function openItemDatabase() {
  beforeAll(async () => {
    db = await openDatabase(['daily-schema.sql'])
  })
  beforeEach(async () => {
    await db.run('begin')
    key = await db.value<string>('select renew_mail_key()')
    sent = 0
    await db.as(DENNY)
  })
  afterEach(() => db.run('rollback'))
  afterAll(() => db.close())
}

type Mail = { items?: Record<string, unknown>[]; food?: unknown; told_at?: string }

export async function deliver({ items = [], ...mail }: Mail, own = key) {
  sent += 1
  const told_at = new Date(Date.now() - 3_600_000 + sent * 1000).toISOString()
  await db.run('reset role')
  await db.run('set local role anon')
  await db.run('select record_mail_items($1, $2)', [
    own,
    JSON.stringify({ told_at, items, food: null, ...mail }),
  ])
  await db.as(DENNY)
  return mail.told_at ?? told_at
}

export const bill = (patch: Record<string, unknown> = {}) => ({
  kind: 'bill',
  state: 'open',
  label: 'Internet Contoh',
  period: monthOf(dayFromNow(5)),
  day: dayFromNow(5),
  amount: 250_000,
  ...patch,
})

export const items = () =>
  db.value<Item[]>(
    `select coalesce(jsonb_agg(to_jsonb(m) order by m.period, m.created_at, m.part), '[]')
     from mail_items m`,
  )

export const reminders = () =>
  db.value<Reminder[]>(
    `select coalesce(jsonb_agg(to_jsonb(r) order by r.start_at), '[]') from reminders r`,
  )

export const answer = (
  id: string | undefined,
  status: string,
  day: string | null = null,
) =>
  db.run('update mail_items set status = $2, day = coalesce($3, day) where id = $1', [
    id,
    status,
    day,
  ])
