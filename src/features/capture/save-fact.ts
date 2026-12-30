import type { TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import type { FactNote } from './entry'
import type { NoteLine } from './note-line'

const KEPT = 'detail, due_on, last_done_on, repeat_months, remind_days'

const rows = () => supabase.from('household_facts')

const isSame = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export async function saveFact(
  line: NoteLine,
  entry: FactNote,
  personId: string,
): Promise<NoteLine> {
  const known = await unwrap(rows().select(`id, title, ${KEPT}`))
  const same = known.find(({ title }) => isSame(title, entry.title))
  if (!same || same.id === line.id) {
    if (same) return line
    await unwrap(
      rows().insert({
        id: line.id,
        created_by: personId,
        kind: entry.factKind,
        title: entry.title,
        detail: entry.detail,
        due_on: entry.dueOn,
        last_done_on: entry.lastDoneOn,
        repeat_months: entry.repeatMonths,
        remind_days: entry.remindDays,
      }),
    )
    return line
  }
  const { id, title: _title, ...before } = same
  const months = before.repeat_months ?? entry.repeatMonths
  const after: TablesUpdate<'household_facts'> = {
    detail: entry.detail ?? before.detail,
    due_on: entry.dueOn ?? (entry.lastDoneOn ? null : before.due_on),
    last_done_on: entry.lastDoneOn ?? before.last_done_on,
    repeat_months: months,
  }
  await unwrap(rows().update(after).eq('id', id))
  return { ...line, replaced: { id, before } }
}

export async function undoFact({ id, replaced }: NoteLine) {
  if (replaced) {
    await unwrap(rows().update(replaced.before).eq('id', replaced.id))
    return
  }
  const left = await unwrap(rows().delete().eq('id', id).select('id'))
  if (left.length === 0) throw new Error('household_facts kept the row')
}
