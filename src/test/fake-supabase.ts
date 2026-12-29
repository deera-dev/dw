import type { Session } from '@supabase/supabase-js'
import { nothingPrepared, session } from './fixtures'

type Rows = Record<string, unknown>

export const recordedWrites: { table: string; action: string; value: unknown }[] = []

export const recordedCalls: { name: string; args: unknown }[] = []

export const recordedLogins: { email: string; password: string }[] = []

type Refusal = { code: string; message: string }

export const recordedFiles: { action: string; path: string; type?: string }[] = []

let storedFiles: Record<string, Blob> = {}
let refusesFiles = false
let tables: Rows = {}
let refusedCall: string | null = null
let closedTable: string | null = null
let currentSession: Session | null = null
let loginError: { code: string } | null = null
let announce: (event: string, session: Session | null) => void = () => undefined

export function setSignedIn(signedIn: boolean) {
  currentSession = signedIn ? session : null
  loginError = null
  recordedLogins.length = 0
}

export function refuseLogin(code: string) {
  loginError = { code }
}

export function setTables(next: Rows) {
  tables = next
  recordedWrites.length = 0
  recordedCalls.length = 0
  recordedFiles.length = 0
  storedFiles = {}
  refusesFiles = false
  refusedCall = null
  closedTable = null
}

export function closeTable(name: string) {
  closedTable = name
}

export function setFiles(next: Record<string, Blob>) {
  storedFiles = next
}

export function refuseFiles() {
  refusesFiles = true
}

export function refuseNextCall(name: string) {
  refusedCall = name
}

function createQuery(name: string, error: Refusal | null = null) {
  let single = false
  const result = () => {
    if (error) return { data: null, error }
    const rows = name in tables ? tables[name] : (nothingPrepared[name] ?? [])
    if (!Array.isArray(rows)) return { data: rows, error: null }
    return { data: single ? (rows[0] ?? null) : rows, error: null, count: rows.length }
  }
  const query: Record<string, unknown> = {
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(result()).then(resolve),
  }
  for (const method of [
    'select',
    'eq',
    'gte',
    'lte',
    'order',
    'limit',
    'in',
    'neq',
    'is',
    'like',
    'or',
    'range',
    'filter',
  ]) {
    query[method] = () => query
  }
  for (const method of ['single', 'maybeSingle']) {
    query[method] = () => {
      single = true
      return query
    }
  }
  for (const action of ['insert', 'update', 'upsert', 'delete']) {
    query[action] = (value: unknown) => {
      if (action === 'insert' && name === closedTable) {
        return createQuery(name, { code: '42501', message: 'not allowed' })
      }
      recordedWrites.push({ table: name, action, value })
      return query
    }
  }
  return query
}

const channel = { on: () => channel, subscribe: () => channel }

const files = {
  download: async (path: string) => {
    recordedFiles.push({ action: 'download', path })
    const data = storedFiles[path]
    return data ? { data, error: null } : { data: null, error: { message: 'missing' } }
  },
  upload: async (path: string, file: Blob) => {
    if (refusesFiles) return { data: null, error: { message: 'Failed to fetch' } }
    recordedFiles.push({ action: 'upload', path, type: file.type })
    return { data: { path }, error: null }
  },
  remove: async (paths: string[]) => {
    for (const path of paths) recordedFiles.push({ action: 'remove', path })
    return { data: paths, error: null }
  },
}

export const fakeSupabase = {
  storage: { from: () => files },
  from: (name: string) => createQuery(name),
  rpc: (name: string, args?: unknown) => {
    if (name === refusedCall) {
      refusedCall = null
      return createQuery(name, { code: 'offline', message: 'offline' })
    }
    recordedCalls.push({ name, args })
    return createQuery(name)
  },
  channel: () => channel,
  removeChannel: () => undefined,
  auth: {
    onAuthStateChange: (listener: (event: string, session: Session | null) => void) => {
      announce = listener
      listener('INITIAL_SESSION', currentSession)
      return { data: { subscription: { unsubscribe: () => undefined } } }
    },
    signInWithPassword: async (login: { email: string; password: string }) => {
      recordedLogins.push(login)
      if (loginError) return { error: loginError }
      announce('SIGNED_IN', session)
      return { error: null }
    },
    signOut: async () => announce('SIGNED_OUT', null),
  },
}
