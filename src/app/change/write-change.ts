import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import type { Proposal, RowChange } from './change'

const flip = ({ before, after, ...row }: RowChange) =>
  ({ ...row, before: after, after: before }) as RowChange

async function write({ table, id, before, after }: RowChange, personId: string) {
  const rows = supabase.from(table as 'reminders')
  if (!after) return unwrap(rows.delete().eq('id', id).select('id'))
  if (before)
    return unwrap(
      rows
        .update(after as object)
        .eq('id', id)
        .select('id'),
    )
  const row = { ...after, id, created_by: personId } as Parameters<typeof rows.insert>[0]
  return unwrap(rows.insert(row).select('id'))
}

async function writeAll(rows: RowChange[], personId: string) {
  const written: RowChange[] = []
  try {
    for (const row of rows) {
      const touched = await write(row, personId)
      if (touched.length === 0) throw new Error(`${row.table} kept the row`)
      written.push(row)
    }
  } catch (error) {
    for (const row of written.toReversed()) {
      await write(flip(row), personId).catch(() => null)
    }
    throw error
  }
}

export function applyChange({ rows }: Proposal, personId: string) {
  return writeAll(rows, personId)
}

export function undoChange({ rows }: Proposal, personId: string) {
  return writeAll(rows.toReversed().map(flip), personId)
}
