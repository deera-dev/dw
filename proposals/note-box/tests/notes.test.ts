import { expect, test } from 'vitest'
import { DENNY, openDatabase, STRANGER, WULAN } from './database.ts'

const { db, as } = await openDatabase('20261227151000_notes.sql')

const add = (body: string) => db.query('insert into notes (body) values ($1)', [body])

async function count() {
  const { rows } = await db.query<{ count: number }>(
    'select count(*)::int as count from notes',
  )
  return rows[0]?.count
}

test('both people see, change and remove a note', async () => {
  await as(DENNY)
  await add('ketemu teman lama')
  await as(WULAN)
  expect(await count()).toBe(1)
  await db.exec("update notes set body = 'ketemu dua teman lama', placed_at = now()")
  await expect(db.query('update notes set created_by = $1', [WULAN])).rejects.toThrow()
  await db.exec('delete from notes')
  expect(await count()).toBe(0)
})

test('a note is written in the own name and is never empty', async () => {
  await as(WULAN)
  const asDenny = 'insert into notes (body, created_by) values ($1, $2)'
  await expect(db.query(asDenny, ['titip salam', DENNY])).rejects.toThrow()
  await expect(add('  ')).rejects.toThrow()
})

test('nobody else can read or write notes', async () => {
  await as(DENNY)
  await add('ketemu teman lama')
  await as(STRANGER)
  expect(await count()).toBe(0)
  await expect(add('halo')).rejects.toThrow()
})
