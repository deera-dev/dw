import { randomUUID } from 'node:crypto'
import { DENNY, WULAN } from './database'
import { db } from './money-plan-steps'

export const PIN = '274951'
export const OTHER_PIN = '805317'

type Access = {
  hasPin: boolean
  changedBy: string | null
  openSeconds: number
  lockedSeconds: number
}

const SECONDS = 1000

export async function signInAs(person: string, session = 'phone', minutesAgo = 60) {
  await db.as(person)
  const timestamp = Math.floor(Date.now() / SECONDS) - minutesAgo * 60
  const claims = { session_id: session, amr: [{ method: 'password', timestamp }] }
  await db.value("select set_config('request.jwt.claims', $1, true)", [
    JSON.stringify(claims),
  ])
}

export const unlock = (pin: string) =>
  db.value<string>('select unlock_documents($1)', [pin])

export const setPin = (next: string, current: string | null = null) =>
  db.value<string>('select set_document_pin($1, $2)', [next, current])

export const access = () => db.value<Access>('select document_access()')

export const isOpen = () => db.value<boolean>('select can_open_documents()')

export const pathIn = (id: string, extension = 'jpg') =>
  `${id}/${randomUUID()}.${extension}`

export const putFile = (path: string, bucket = 'documents') =>
  db.run('insert into storage.objects (bucket_id, name) values ($1, $2)', [bucket, path])

export const putDocument = (id: string, title: string, paths: string[]) =>
  db.run('insert into documents (id, title, paths) values ($1, $2, $3)', [
    id,
    title,
    paths,
  ])

export const count = (table: string) =>
  db.value<number>(`select count(*)::int from ${table}`)

export async function asOwner(sql: string) {
  await db.run('reset role')
  await db.run(sql)
}

export async function withoutLogin() {
  await db.run('reset role')
  await db.run("set local request.jwt.claim.sub = ''")
  await db.value("select set_config('request.jwt.claims', '', true)")
  await db.run('set local role anon')
}

export async function startWithPin() {
  await signInAs(WULAN, 'her-phone')
  await setPin(PIN)
  await signInAs(DENNY)
}
