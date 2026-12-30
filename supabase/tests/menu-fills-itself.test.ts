import { expect, test } from 'vitest'
import { DENNY, STRANGER, WULAN } from './database'
import { db, openTestDatabase } from './money-plan-steps'

openTestDatabase(['daily-schema.sql'])

const MORNING = '2026-12-10 05:30+07'
const EVENING = '2026-12-10 19:30+07'

async function addRecipes(names: string[]) {
  for (const name of names) {
    await db.run('insert into recipes (name, created_by) values ($1, auth.uid())', [name])
  }
}

const plan = (day: string, menu: string, type = 'malam') =>
  db.run(
    `insert into meal_plans (meal_date, meal_type, menu_description, created_by)
     values ($1, $2, $3, auth.uid())
     on conflict (meal_date, meal_type) do update
     set menu_description = excluded.menu_description, recipe_id = null`,
    [`2026-12-${day}`, type, menu],
  )

async function fill(now = EVENING) {
  await db.run('reset role')
  await db.run("set local request.jwt.claim.sub = ''")
  const filled = await db.value<number>('select fill_menu($1)', [now])
  await db.as(DENNY)
  return filled
}

const menu = () =>
  db.value<string[]>(
    `select array_agg(
       to_char(meal_date, 'DD') || ' ' || meal_type || ' ' || menu_description
         || case when filled_by_dw_at is null then '' else ' (DW)' end
       order by meal_date, meal_type)
     from meal_plans where meal_date >= '2026-12-10'`,
  )

const idOn = (day: string, type = 'malam') =>
  db.value<string>('select id from meal_plans where meal_date = $1 and meal_type = $2', [
    `2026-12-${day}`,
    type,
  ])

test('fills the empty evenings, what was eaten longest ago first', async () => {
  await addRecipes(['Soto', 'Rendang', 'Tempe', 'Pecel'])
  await plan('09', 'Soto')
  await plan('05', 'Tempe')
  await plan('13', 'Bakso')
  expect(await fill()).toBe(6)
  expect(await menu()).toEqual([
    '11 malam Pecel (DW)',
    '12 malam Rendang (DW)',
    '13 malam Bakso',
    '14 malam Tempe (DW)',
    '15 malam Soto (DW)',
    '16 malam Pecel (DW)',
    '17 malam Rendang (DW)',
  ])
  expect(await fill()).toBe(0)
})

test('fills today only for meals that are still to come', async () => {
  await addRecipes(['Soto', 'Rendang', 'Tempe'])
  await plan('05', 'Bubur', 'sarapan')
  await plan('05', 'Pecel')
  await fill(MORNING)
  expect((await menu()).slice(0, 2)).toEqual([
    '10 malam Rendang (DW)',
    '10 sarapan Bubur (DW)',
  ])
})

test('fills nothing with too few dishes to choose from', async () => {
  await addRecipes(['Soto', 'Rendang'])
  expect(await fill()).toBe(0)
})

test('what a person writes replaces what DW filled in', async () => {
  await addRecipes(['Soto', 'Rendang', 'Tempe'])
  await fill()
  await db.as(WULAN)
  await plan('11', 'Bakso')
  await db.run("update meal_plans set menu_description = 'Mi goreng' where id = $1", [
    await idOn('12'),
  ])
  await fill()
  expect((await menu()).slice(0, 2)).toEqual(['11 malam Bakso', '12 malam Mi goreng'])
})

test('one tap gives another dish and keeps going round', async () => {
  await addRecipes(['Soto', 'Rendang', 'Tempe', 'Pecel', 'Asem'])
  for (const day of ['13', '14', '15', '16', '17']) await plan(day, 'Bakso')
  await fill()
  expect((await menu()).slice(0, 2)).toEqual([
    '11 malam Asem (DW)',
    '12 malam Pecel (DW)',
  ])
  const swap = async () =>
    db.value('select swap_meal($1, $2)', [await idOn('11'), EVENING])
  expect(await swap()).toBe('Rendang')
  expect(await swap()).toBe('Soto')
  expect(await swap()).toBe('Tempe')
  expect(await swap()).toBe('Asem')
  expect((await menu())[0]).toBe('11 malam Asem (DW)')
  await plan('11', 'Bakso')
  await expect(swap()).rejects.toThrow('meal_changed')
})

test('an emptied evening stays empty', async () => {
  await addRecipes(['Soto', 'Rendang', 'Tempe'])
  await plan('12', 'Bakso')
  await fill()
  await db.run('delete from meal_plans where id = $1', [await idOn('11')])
  expect(await fill()).toBe(0)
  await db.run('delete from meal_plans where id = $1', [await idOn('12')])
  expect(await fill()).toBe(0)
})

test('one switch empties what DW filled in, and fills it again', async () => {
  await addRecipes(['Soto', 'Rendang', 'Tempe'])
  await db.run(
    `insert into meal_plans (meal_date, meal_type, menu_description, created_by)
     values (current_date + 2, 'malam', 'Bakso', auth.uid())`,
  )
  const menus = () => db.value('select count(*)::int from meal_plans')
  const filled = await db.value<number>('select set_menu_filling(true)')
  expect(filled).toBeGreaterThanOrEqual(6)
  expect(await db.value('select set_menu_filling(false)')).toBe(filled)
  expect(await menus()).toBe(1)
  expect(await fill('2026-12-10 05:30+07')).toBe(0)
  expect(await db.value("select menu_automation() ->> 'status'")).toBe('off')
  expect(await db.value('select set_menu_filling(true)')).toBe(filled)
})

test('makes no push of its own and tells the server what it did', async () => {
  await addRecipes(['Soto', 'Rendang', 'Tempe'])
  await fill()
  await db.run('select swap_meal($1)', [await idOn('11')])
  await db.run('reset role')
  expect(
    await db.value("select count(*)::int from push_events where kind = 'meal'"),
  ).toBe(0)
  const report = await db.value<{ meals: unknown[] }>('select menu_automation($1)', [
    EVENING,
  ])
  expect(report).toMatchObject({ status: 'on', dishes: 3, needed: 3 })
  expect(report.meals).toHaveLength(2)
  expect(report.meals[0]).toMatchObject({
    date: '2026-12-11',
    type: 'malam',
    isFromDw: true,
  })
  await db.as(WULAN)
  await plan('11', 'Bakso')
  await db.run('reset role')
  expect(
    await db.value("select count(*)::int from push_events where kind = 'meal'"),
  ).toBe(1)
})

test('a stranger cannot swap, switch or see anything', async () => {
  await addRecipes(['Soto', 'Rendang', 'Tempe'])
  await fill()
  const id = await idOn('11')
  await db.run('savepoint before')
  await expect(db.run('select fill_menu()')).rejects.toThrow(/permission denied/)
  await db.run('rollback to before')
  await db.as(STRANGER)
  await db.run('savepoint before')
  for (const sql of [`select swap_meal('${id}')`, 'select set_menu_filling(false)']) {
    await expect(db.run(sql)).rejects.toThrow('not_allowed')
    await db.run('rollback to before')
  }
  expect(await db.value('select menu_automation($1)', [EVENING])).toMatchObject({
    dishes: 0,
    meals: [],
  })
})
