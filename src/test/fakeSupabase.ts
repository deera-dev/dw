type Rows = Record<string, unknown[]>

export const recordedWrites: { table: string; action: string; value: unknown }[] = []

let tables: Rows = {}

export function setTables(next: Rows) {
  tables = next
  recordedWrites.length = 0
}

function createQuery(name: string) {
  let single = false
  const result = () => {
    const rows = tables[name] ?? []
    return { data: single ? (rows[0] ?? null) : rows, error: null, count: rows.length }
  }
  const query: Record<string, unknown> = {
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(result()).then(resolve),
  }
  for (const method of ['select', 'eq', 'gte', 'lte', 'order', 'limit', 'in', 'neq']) {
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
      recordedWrites.push({ table: name, action, value })
      return query
    }
  }
  return query
}

const channel = { on: () => channel, subscribe: () => channel }

export const fakeSupabase = {
  from: createQuery,
  rpc: createQuery,
  channel: () => channel,
  removeChannel: () => undefined,
  auth: {},
}
