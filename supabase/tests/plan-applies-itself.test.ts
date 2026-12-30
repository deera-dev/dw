import { expect, test } from 'vitest'
import { DENNY, STRANGER } from './database'
import { db, openTestDatabase, plan } from './money-plan-steps'

openTestDatabase(['daily-schema.sql'])

const NOW = '2026-12-10 05:30+07'
const LATER = '2026-12-11 05:30+07'

type Automation = Record<string, unknown> & { status: string }

const automation = (now = NOW) =>
  db.value<Automation>('select plan_automation($1)', [now])

async function prepare(balance = 5_000_000) {
  await db.run(
    `insert into accounts (name, type, initial_balance, created_by) values ('Rekening', 'bank', $1, $2)`,
    [balance, DENNY],
  )
  await db.run(
    `insert into transactions (type, amount, category, recorded_by, transaction_date)
     select 'pengeluaran', 900000, 'Belanja', auth.uid(), d::date
     from unnest(array['2026-11-01', '2026-10-03']) d`,
  )
}

async function fill(now = NOW) {
  await db.run('reset role')
  await db.run("set local request.jwt.claim.sub = ''")
  const filled = await db.value<boolean>('select fill_money_plan($1)', [now])
  await db.as(DENNY)
  return filled
}

const count = (table: string) => db.value<number>(`select count(*)::int from ${table}`)

test('divides the month by itself, once, and says so', async () => {
  await prepare()
  expect(await fill()).toBe(true)
  expect(await fill(LATER)).toBe(false)
  expect(await plan('2026-12-01')).toMatchObject({
    isAllocated: true,
    unassigned: 4_100_000,
    pockets: [{ name: 'Belanja', allocated: 900_000 }],
  })
  const report = await automation()
  expect(report).toMatchObject({ status: 'divided', isOn: true, isUndone: false })
  expect(report.filledAt).toBeTruthy()
})

test('waits while the money is not there, and divides once it comes', async () => {
  await prepare(100_000)
  expect(await fill()).toBe(false)
  expect((await automation()).status).toBe('short')
  await db.run('update accounts set initial_balance = 5000000')
  expect(await fill(LATER)).toBe(true)
})

test('waits until the open questions about the records are answered', async () => {
  await prepare()
  await db.run('reset role')
  await db.run(
    `insert into money_entries
       (source, source_key, person_id, direction, amount, occurred_at, status, reason)
     select 'email', n::text, $1, 'out', 1000, '2026-12-09', 'needs_review', 'category'
     from generate_series(1, 5) n`,
    [DENNY],
  )
  expect(await fill()).toBe(false)
  expect(await automation()).toMatchObject({ status: 'ready', hasManyQuestions: true })
  await db.run('reset role')
  await db.run("delete from money_entries where source_key = '1'")
  expect(await fill(LATER)).toBe(true)
})

test('one tap takes everything back, and that month stays theirs', async () => {
  await prepare()
  await fill()
  await db.run('select undo_money_plan()')
  expect(await count('pockets')).toBe(0)
  expect(await count('pocket_allocations')).toBe(0)
  expect(await count('budget_settings')).toBe(0)
  expect(await fill(LATER)).toBe(false)
  expect(await automation()).toMatchObject({
    status: 'ready',
    isUndone: true,
    filledAt: null,
  })
  await db.run('select use_money_draft($1)', ['2026-12-10'])
  expect(await automation()).toMatchObject({ status: 'divided', filledAt: null })
})

test('what they changed cannot be taken back in one go any more', async () => {
  await prepare()
  await fill()
  await db.run('update pocket_allocations set amount = 800000')
  expect((await automation()).filledAt).toBeNull()
  await expect(db.run('select undo_money_plan()')).rejects.toThrow('plan_changed')
})

test('switched off it leaves the month alone, switched on it goes on', async () => {
  await prepare()
  await db.run('select set_plan_filling(false)')
  expect(await fill()).toBe(false)
  expect(await automation()).toMatchObject({ status: 'ready', isOn: false })
  await db.run('select set_plan_filling(true)')
  expect(
    await db.value('select fills_plan and fills_menu from automation_settings'),
  ).toBe(true)
})

test('runs with the other jobs and is part of the report', async () => {
  await prepare()
  await db.run('reset role')
  await db.run('select fill_in($1)', [NOW])
  await db.run('set local role service_role')
  expect(await db.value('select automation_report($1)', [NOW])).toMatchObject({
    plan: { status: 'divided', month: '2026-12' },
  })
})

test('one broken part leaves the rest of the report standing', async () => {
  await db.run('reset role')
  await db.run('drop function plan_automation(timestamptz)')
  expect(await db.value('select automation_report($1)', [NOW])).toMatchObject({
    menu: { status: 'needs_dishes' },
    order: { meal: 'siang' },
    plan: null,
  })
})

test('a stranger can do none of it', async () => {
  await prepare()
  await fill()
  await db.as(STRANGER)
  await db.run('savepoint before')
  for (const sql of [
    'select undo_money_plan()',
    'select use_money_draft()',
    'select set_plan_filling(false)',
  ]) {
    await expect(db.run(sql)).rejects.toThrow('not_allowed')
    await db.run('rollback to before')
  }
  await expect(db.run('select fill_money_plan()')).rejects.toThrow(/permission denied/)
})
