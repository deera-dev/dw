import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest'
import { DENNY, openDatabase, STRANGER, type TestDatabase, WULAN } from './database'
import { addBothPhones, readFacts } from './notification-steps'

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

async function answer(person: string, kind: string, ref: string, given: string) {
  await db.run('reset role')
  await db.run('set local role service_role')
  await db.run('select push_answer($1, $2, $3, $4)', [person, kind, ref, given])
  await db.run('reset role')
}

async function askForFan() {
  await db.as(DENNY)
  return db.value<string>(
    `insert into purchases (name, price, category, status)
     values ('Kipas', 600000, 'Rumah', 'asking') returning id`,
  )
}

test('an answer from the lock screen counts as that person', async () => {
  const fan = await askForFan()
  await answer(WULAN, 'purchase', fan, 'yes')
  expect(await db.value('select status from purchases')).toBe('agreed')
  expect(await db.value('select answered_by from purchases')).toBe(WULAN)
  const { events } = await readFacts(db)
  expect(events).toMatchObject([{ kind: 'purchase_agreed', actor: WULAN }])
})

test('nobody answers their own question, and nobody answers twice', async () => {
  const fan = await askForFan()
  await db.run('savepoint asked')
  await expect(answer(DENNY, 'purchase', fan, 'yes')).rejects.toThrow('purchase_not_open')
  await db.run('rollback to asked')
  await answer(WULAN, 'purchase', fan, 'no')
  await expect(answer(WULAN, 'purchase', fan, 'yes')).rejects.toThrow('purchase_not_open')
})

test('a glass of water is saved for whoever drank it', async () => {
  await answer(WULAN, 'water', WULAN, 'yes')
  expect(await db.value('select created_by from water_logs')).toBe(WULAN)
  const wulan = (await readFacts(db)).people.find(({ id }) => id === WULAN)
  expect(wulan).toMatchObject({ tracksWater: true })
})

test('one of them saying nothing was missed counts for both, today and yesterday', async () => {
  const day = (back: number) =>
    db.value<string>(
      `select ((now() at time zone 'Asia/Jakarta')::date - $1::integer)::text`,
      [back],
    )
  await answer(WULAN, 'day', await day(1), 'yes')
  expect((await readFacts(db)).today).toMatchObject({ isChecked: false })
  await answer(WULAN, 'day', await day(0), 'yes')
  await answer(DENNY, 'day', await day(0), 'yes')
  expect((await readFacts(db)).today).toMatchObject({ isChecked: true })
  await db.as(DENNY)
  expect(
    await db.value('select checked_by from money_day_checks order by day desc limit 1'),
  ).toBe(WULAN)
  await expect(answer(WULAN, 'day', await day(2), 'yes')).rejects.toThrow('answer_wrong')
})

test.each([
  [STRANGER, 'water', 'yes'],
  [WULAN, 'water', 'no'],
  [WULAN, 'transactions', 'yes'],
  [WULAN, 'day', 'yes'],
])('refuses %s, %s, %s', async (person, kind, given) => {
  await expect(answer(person, kind, WULAN, given)).rejects.toThrow(/missing|wrong/)
})

test('only the server can pass an answer on', async () => {
  await db.as(WULAN)
  await expect(
    db.run("select push_answer($1, 'water', 'any', 'yes')", [WULAN]),
  ).rejects.toThrow(/permission denied/)
})
