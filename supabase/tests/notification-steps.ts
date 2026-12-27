import { DENNY, type TestDatabase, WULAN } from './database'

type Facts = {
  people: Record<string, unknown>[]
  events: Record<string, unknown>[]
  pockets: Record<string, unknown>[]
}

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

export const addSpending = (db: TestDatabase, amount = 25_000) =>
  db.run(
    `insert into transactions (type, amount, category, description, recorded_by)
     values ('pengeluaran', $1, 'Makan', 'Kopi', auth.uid())`,
    [amount],
  )
