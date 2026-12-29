import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'

export const DENNY = '00000000-0000-4000-8000-000000000001'
export const WULAN = '00000000-0000-4000-8000-000000000002'
export const STRANGER = '00000000-0000-4000-8000-000000000009'

const FOLDER = resolve(process.cwd(), 'supabase')
const MIGRATIONS = resolve(FOLDER, 'migrations')

export type TestDatabase = {
  as: (userId: string) => Promise<void>
  value: <Value>(sql: string, params?: unknown[]) => Promise<Value>
  run: (sql: string, params?: unknown[]) => Promise<void>
  close: () => Promise<void>
}

export async function openDatabase(
  olderSchemas: string[] = [],
  sqlBefore: Record<string, string> = {},
): Promise<TestDatabase> {
  const db = new PGlite()
  const loadSchema = (file: string) =>
    db.exec(readFileSync(resolve(FOLDER, 'tests', file), 'utf8'))
  await loadSchema('existing-schema.sql')
  await loadSchema('storage-schema.sql')
  await db.query('insert into profiles (id, name) values ($1, $2), ($3, $4)', [
    DENNY,
    'denny',
    WULAN,
    'wulan',
  ])
  for (const file of olderSchemas) await loadSchema(file)
  for (const file of readdirSync(MIGRATIONS).sort()) {
    await db.exec(sqlBefore[file] ?? '')
    await db.exec(readFileSync(resolve(MIGRATIONS, file), 'utf8'))
  }

  async function value<Value>(sql: string, params: unknown[] = []) {
    const { rows } = await db.query<Record<string, Value>>(sql, params)
    return Object.values(rows[0] ?? {})[0] as Value
  }

  return {
    value,
    run: async (sql, params = []) => {
      await db.query(sql, params)
    },
    as: async (userId) => {
      await db.exec(
        `reset role; set local request.jwt.claim.sub = '${userId}'; set local role authenticated`,
      )
    },
    close: () => db.close(),
  }
}
