import { expect, test } from 'vitest'
import { thingOf } from '../../src/features/meals/shopping/thing'
import { DENNY, STRANGER, WULAN } from './database'
import { db, openTestDatabase } from './money-plan-steps'

openTestDatabase(['daily-schema.sql'])

const at = (day: string, hour = '05:30') => `2026-12-${day} ${hour}+07`

type Overview = {
  staples: { title: string; lastBought: string | null; lastsDays: number | null }[]
  added: string[]
  ask: string | null
}

const overview = (day: string) =>
  db.value<Overview>('select staples_overview($1)', [at(day)])

const staple = async (title: string, day: string) =>
  (await overview(day)).staples.find((each) => each.title === title)

async function bought(title: string, ...days: string[]) {
  for (const day of days) {
    await db.run(
      `insert into shopping_items (title, is_done, created_at, cleared_at)
       values ($1, true, $2::timestamptz - interval '1 hour', $2)`,
      [title, at(day, '10:00')],
    )
  }
}

async function sign(title: string, kind: string, day: string) {
  await db.run('insert into staple_signs (thing, sign, noted_on) values ($1, $2, $3)', [
    thingOf(title),
    kind,
    `2026-12-${day}`,
  ])
}

async function fill(day: string) {
  await db.run('reset role')
  const filled = await db.value<number>('select fill_shopping($1)', [at(day)])
  await db.as(DENNY)
  return filled
}

test('sees the same thing as the app does', async () => {
  for (const title of [
    'Ayam 1 ekor',
    '2 kg Beras',
    'susu UHT 1 liter',
    '12',
    'Mie-instan',
  ]) {
    expect(await db.value('select thing_key($1)', [title])).toBe(thingOf(title))
  }
})

test('names no day before it has seen two stretches', async () => {
  await bought('Galon', '01', '08')
  expect(await staple('Galon', '10')).toMatchObject({
    lastBought: '2026-12-08',
    lastsDays: null,
  })
  expect(await fill('20')).toBe(0)
  await bought('Galon', '15')
  expect(await staple('Galon', '16')).toMatchObject({ lastsDays: 7 })
})

test('puts it on the list the day before it runs out, once, without a push', async () => {
  await bought('Galon', '01', '08', '15')
  expect(await fill('20')).toBe(0)
  expect(await fill('21')).toBe(1)
  expect(await fill('21')).toBe(0)
  expect((await overview('21')).added).toEqual(['Galon'])
  await db.run('reset role')
  expect(await db.value('select count(*)::int from push_events')).toBe(0)
})

test('a tap on out is known earlier than the next purchase', async () => {
  await bought('Susu UHT', '01', '11')
  await sign('Susu', 'out', '05')
  await sign('Susu', 'out', '15')
  expect(await staple('Susu', '16')).toMatchObject({
    lastBought: '2026-12-11',
    lastsDays: 4,
  })
  await bought('Roti susu', '16')
  expect(await staple('Susu', '17')).toMatchObject({ lastBought: '2026-12-11' })
})

test('learns what is bought again and again without being told', async () => {
  await bought('Telur 1 kg', '02', '10')
  expect(await staple('Telur 1 kg', '11')).toBeUndefined()
  await bought('Telur', '18')
  expect(await staple('Telur', '19')).toMatchObject({ lastsDays: 8 })
  await db.run("select track_staple('Telur', false)")
  expect(await fill('25')).toBe(0)
})

test('still at home takes it off the list and waits a few days', async () => {
  await bought('Galon', '01', '08', '15')
  await fill('21')
  await db.run("select answer_staple('Galon', 'still')")
  expect((await overview('21')).added).toEqual([])
  await sign('Galon', 'still', '21')
  expect(await fill('22')).toBe(0)
  expect(await fill('23')).toBe(1)
})

test('taking it off the list anywhere means that it is still at home', async () => {
  await bought('Galon', '01', '08', '15')
  await fill('21')
  await db.run('delete from shopping_items where cleared_at is null')
  expect(await db.value("select sign from staple_signs where thing = 'galon'")).toBe(
    'still',
  )
})

test('one tap says it is out, another takes that back or says it was bought', async () => {
  await db.as(WULAN)
  await db.run("select answer_staple('Galon', 'out')")
  await db.run("select answer_staple('Galon', 'out')")
  const open = 'select count(*)::int from shopping_items where cleared_at is null'
  expect(await db.value(open)).toBe(1)
  await db.run("select answer_staple('Galon', 'still')")
  expect(await db.value(open)).toBe(0)
  await db.run("select answer_staple('Galon', 'out')")
  await db.run("select answer_staple('Galon', 'bought')")
  expect(await db.value(open)).toBe(0)
})

test('asks about one thing at a time and not again for days', async () => {
  expect((await overview('10')).ask).toBe('Galon')
  await sign('Galon', 'still', '10')
  expect((await overview('10')).ask).toBe('Susu')
  await sign('Susu', 'out', '10')
  expect((await overview('13')).ask).toBeNull()
  expect((await overview('14')).ask).toBe('Galon')
})

test('a stranger changes and sees nothing', async () => {
  await db.as(STRANGER)
  expect(await overview('10')).toEqual({ staples: [], added: [], ask: null })
  await expect(db.run("select answer_staple('Galon', 'out')")).rejects.toThrow(
    'not_allowed',
  )
})
