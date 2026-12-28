import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest'
import { DENNY, openDatabase, type TestDatabase, WULAN } from './database'
import { addBothPhones, addSpending, readFacts } from './notification-steps'

let db: TestDatabase

beforeAll(async () => {
  db = await openDatabase(['daily-schema.sql'])
})
beforeEach(async () => {
  await db.run('begin')
  await addBothPhones(db)
})
afterEach(() => db.run('rollback'))
afterAll(() => db.close())

test('everything is on until it is switched off', async () => {
  const standard = {
    muted: [],
    quietFrom: '22:00',
    quietTo: '06:00',
    hidesAmounts: false,
    needsWater: true,
    needsExercise: true,
  }
  expect((await readFacts(db)).people).toMatchObject([standard, standard])
  await db.as(DENNY)
  await db.run(
    "insert into push_preferences (muted, quiet_from, hides_amounts) values ('{money}', '21:00', true)",
  )
  const denny = (await readFacts(db)).people.find(({ id }) => id === DENNY)
  expect(denny).toMatchObject({
    muted: ['money'],
    quietFrom: '21:00',
    hidesAmounts: true,
  })
  await db.as(WULAN)
  expect(await db.value('select count(*)::int from push_preferences')).toBe(0)
})

test('water, movement and pregnancy decide what is still needed', async () => {
  await db.run('reset role')
  await db.run("update profiles set gender = 'pria' where id = $1", [DENNY])
  await db.run(
    "insert into pregnancy_profile (is_enabled, tracking_mode) values (true, 'hamil')",
  )
  await db.run('insert into water_logs (amount_glasses, created_by) values (8, $1)', [
    DENNY,
  ])
  const { people } = await readFacts(db)
  const find = (person: string) => people.find(({ id }) => id === person)
  expect(find(DENNY)).toMatchObject({ needsWater: false, needsExercise: true })
  expect(find(WULAN)).toMatchObject({ needsWater: true, needsExercise: false })
})

test('knows how full each pocket is', async () => {
  await db.as(DENNY)
  await db.run('select save_budget_settings(1, 1000000)')
  await db.run(
    "select save_pocket(null, 'Makan', 'spending', null, 'return', null, null, '{Makan}')",
  )
  await db.run(
    "insert into pocket_allocations (pocket_id, month, amount) select id, date_trunc('month', current_date)::date, 100000 from pockets",
  )
  await addSpending(db, 80_000)
  expect((await readFacts(db)).pockets).toMatchObject([
    { name: 'Makan', kind: 'spending', planned: 100_000, spent: 80_000 },
  ])
})

test('only the server reads the facts and the events', async () => {
  await db.as(DENNY)
  await db.run('savepoint before')
  for (const sql of [
    'select push_facts()',
    'select push_tick()',
    'select * from push_events',
    "select wake_push_sender('{}')",
  ]) {
    await expect(db.run(sql)).rejects.toThrow(/permission denied/)
    await db.run('rollback to before')
  }
})

test('the tick wakes the sender', async () => {
  await db.run('reset role')
  await db.run('select push_tick()')
  expect(await db.value('select body from net.requests')).toEqual({})
})
