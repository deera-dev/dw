import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest'
import type { PersonalFacts } from '../functions/send-web-push/personal-facts'
import { DENNY, openDatabase, STRANGER, type TestDatabase, WULAN } from './database'

let db: TestDatabase

beforeAll(async () => {
  db = await openDatabase(['daily-schema.sql', 'personal-schema.sql'])
})
beforeEach(() => db.run('begin'))
afterEach(() => db.run('rollback'))
afterAll(() => db.close())

const NOW = '2026-03-10T07:00:00+07:00'

async function readPersonal(): Promise<PersonalFacts> {
  await db.run('reset role')
  await db.run('set local role service_role')
  return db.value<PersonalFacts>('select personal_facts($1)', [NOW])
}

const addErrand = (title: string, more = 'null, null') =>
  db.value<string>(
    `insert into errands (title, assigned_to, due_on, due_time)
     values ($1, $2, ${more}) returning id`,
    [title, WULAN],
  )

const addFact = (title: string, detail: string | null, dueOn: string | null = null) =>
  db.run(
    `insert into household_facts (kind, title, detail, due_on, remind_days)
     values ('document', $1, $2, $3, 30)`,
    [title, detail, dueOn],
  )

test.each(['errands', 'household_facts'])('%s are for the two of them', async (table) => {
  await db.as(DENNY)
  await addErrand('Beli galon')
  await addFact('STNK motor', null)
  await db.as(WULAN)
  expect(await db.value(`select count(*)::int from ${table}`)).toBe(1)
  await db.run(`update ${table} set title = 'Lain'`)
  await db.as(STRANGER)
  expect(await db.value(`select count(*)::int from ${table}`)).toBe(0)
  expect(await db.value(`select has_table_privilege('anon', '${table}', 'select')`)).toBe(
    false,
  )
  await expect(db.run(`insert into ${table} default values`)).rejects.toThrow()
})

test.each([
  ['KTP', '3171234567890001'],
  ['Kartu', '4111 1111 1111 1111'],
  ['Paspor X1234567', null],
])('the number of %s is refused', async (title, detail) => {
  await db.as(DENNY)
  await expect(addFact(title, detail)).rejects.toThrow('hold_no_numbers')
})

test('sizes and dates are not taken for numbers', async () => {
  await db.as(DENNY)
  await addFact('Ukuran sepatu Wulan', '38, kalau Converse 37,5')
  await addFact('Servis motor', 'tiap 2.500 km, terakhir 12-05-2026')
  expect(await db.value('select count(*)::int from household_facts')).toBe(2)
})

test('the sender knows what is open, coming, and where they go', async () => {
  await db.as(DENNY)
  const errand = await addErrand('Beli galon', "'2026-03-10', '17:00'")
  await addFact('STNK motor', null, '2026-04-09')
  await addFact('Paspor', null, '2026-12-01')
  await db.run(
    `insert into reminders (title, start_at, created_by, place, travel_minutes, bring)
     values ('Arisan', $1, $2, 'Rumah Bu Contoh', 45, '{kue}'),
       ('Vitamin', $1, $2, null, null, '{}')`,
    [NOW, DENNY],
  )
  await db.run(
    `insert into saved_places (name, category, latitude, longitude)
     values ('Rumah', 'rumah', -1.23456, 100.98765)`,
  )
  const trip = await db.value<string>(
    `insert into travel_plans (destination, planned_date, created_by)
     values ('Bandung', '2026-03-11', $1) returning id`,
    [DENNY],
  )
  await db.run(
    `insert into travel_checklist_items (travel_plan_id, title, is_done)
     values ($1, 'Charger', false), ($1, 'Jaket', true)`,
    [trip],
  )
  expect(await readPersonal()).toMatchObject({
    errands: [
      {
        id: errand,
        assignedTo: WULAN,
        assignedName: 'wulan',
        createdBy: DENNY,
        createdName: 'denny',
        dueOn: '2026-03-10',
        dueTime: '17:00',
        doneAt: null,
      },
    ],
    facts: [{ title: 'STNK motor', dueOn: '2026-04-09', remindDays: 30 }],
    outings: [{ place: 'Rumah Bu Contoh', travelMinutes: 45, bring: ['kue'] }],
    trips: [{ destination: 'Bandung', day: '2026-03-11', left: ['Charger'] }],
    area: { latitude: -1.2, longitude: 101 },
  })
})

test('the button on the lock screen finishes an errand once', async () => {
  await db.as(DENNY)
  const errand = await addErrand('Beli galon')
  await db.run('reset role')
  await db.run('set local role service_role')
  await db.run("select push_answer($1, 'errand', $2, 'yes')", [WULAN, errand])
  await db.run("select push_answer($1, 'errand', $2, 'yes')", [DENNY, errand])
  await db.run('reset role')
  expect(await db.value('select done_by from errands')).toBe(WULAN)
})

test('nobody signed in can call the functions of the sender', async () => {
  for (const name of ['personal_facts(timestamptz)', 'answer_errand(uuid, uuid, text)']) {
    for (const role of ['anon', 'authenticated']) {
      expect(
        await db.value(`select has_function_privilege('${role}', '${name}', 'execute')`),
      ).toBe(false)
    }
  }
})
