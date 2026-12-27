import type { Facts, PushPerson } from '../functions/send-web-push/facts'
import { joinMessages } from '../functions/send-web-push/message'
import { planFor } from '../functions/send-web-push/plan'
import { DENNY, type TestDatabase, WULAN } from './database'

export async function addBothPhones(db: TestDatabase) {
  for (const person of [DENNY, WULAN]) {
    await db.as(person)
    await db.run(
      "insert into push_subscriptions (endpoint, p256dh, auth) values ($1, 'key', 'auth')",
      [`https://push.example.com/${person}`],
    )
  }
}

export async function readFacts(db: TestDatabase): Promise<Facts> {
  await db.run('reset role')
  await db.run('set local role service_role')
  const facts = await db.value<Facts>('select push_facts(clock_timestamp())')
  await db.run('reset role')
  return facts
}

const DAYTIME = {
  quietFrom: '00:00',
  quietTo: '00:00',
  muted: ['exercise', 'water'],
} satisfies Partial<PushPerson>

export function noticesFor(person: string, facts: Facts, now = new Date()): string[] {
  const found = facts.people.find(({ id }) => id === person)
  if (!found) throw new Error('person_missing')
  const messages = planFor(now, { ...found, ...DAYTIME }, { ...facts, meals: [] }, [])
  return joinMessages(messages.filter(({ key }) => !key.startsWith('menu:'))).map(
    ({ notice: { title, body } }) => (body ? `${title}: ${body}` : title),
  )
}

export const addSpending = (db: TestDatabase, amount = 25_000) =>
  db.run(
    `insert into transactions (type, amount, category, description, recorded_by)
     values ('pengeluaran', $1, 'Makan', 'Kopi', auth.uid())`,
    [amount],
  )
