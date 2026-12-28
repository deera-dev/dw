import type { ChangeWish } from '@/features/capture/read-change'
import { afterDone, datesOf, describeFact } from '@/features/facts/fact'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { cancelRecord, finishErrand, markBought } from './cancel-record'
import type { Proposal, RowChange } from './change'
import { describeWhen } from './describe-when'
import { moveRecord } from './move-record'
import type { Changeable } from './records'

const text = messages.chat.changes

function renameRow(record: Changeable, title: string): RowChange | null {
  if (record.kind === 'meal') {
    const { id, menu_description, recipe_id } = record.row
    return {
      table: 'meal_plans',
      id,
      before: { menu_description, recipe_id },
      after: { menu_description: title, recipe_id: null },
    }
  }
  if (record.kind === 'errand' || record.kind === 'fact') {
    const { row } = record
    return {
      table: record.kind === 'fact' ? 'household_facts' : 'errands',
      id: row.id,
      before: { title: row.title },
      after: { title },
    }
  }
  if (record.kind !== 'reminder' && record.kind !== 'date') return null
  const { row } = record
  return {
    table: 'reminders',
    id: row.id,
    before: { title: row.title },
    after: { title },
  }
}

export type ProposeContext = { records: Changeable[]; now: Date; personId: string }

export function propose(
  wish: ChangeWish,
  record: Changeable,
  { records, now, personId }: ProposeContext,
): Proposal | string {
  const { action, toTitle } = wish
  const proposal = {
    id: record.row.id,
    title: record.title,
    was: describeWhen(record, toDateKey(now)),
    note: null,
  }
  if (action === 'done' && record.kind === 'errand') {
    const rows = [finishErrand(record.row, personId)]
    return { ...proposal, becomes: text.finished, rows }
  }
  if (action === 'done' && record.kind === 'fact') {
    const today = toDateKey(now)
    const { row } = record
    const after = afterDone(row, today)
    const becomes = describeFact({ ...row, ...after }, today)
    const change = { id: row.id, before: datesOf(row), after }
    return { ...proposal, becomes, rows: [{ table: 'household_facts', ...change }] }
  }
  if (action === 'done' && record.kind === 'shopping') {
    return { ...proposal, becomes: text.bought, rows: [markBought(record.row)] }
  }
  if (action !== 'change') {
    return { ...proposal, becomes: text.cancelled, rows: [cancelRecord(record)] }
  }
  if (toTitle) {
    const row = renameRow(record, toTitle)
    if (!row) return text.unchangeable
    return { ...proposal, was: record.title, becomes: toTitle, rows: [row] }
  }
  const move = moveRecord(record, wish, records, now)
  return typeof move === 'string' ? move : { ...proposal, ...move }
}
