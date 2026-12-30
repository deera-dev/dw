import type { ChangeWish } from '@/features/capture/read-change'
import { nextYearly, toDateKey, toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { Proposal, RowChange } from './change'
import { describeWhen } from './describe-when'
import { movedMoment } from './move-time'
import type { Changeable } from './records'

const text = messages.chat.changes
const MORNING = '08:00'

type Meal = Extract<Changeable, { kind: 'meal' }>
type Move = Pick<Proposal, 'becomes' | 'note' | 'rows'>
type Moment = { day: string; time: string | null }

function mealRows({ row }: Meal, other: Meal | undefined, day: string): RowChange[] {
  const table = 'meal_plans'
  const { id, meal_date, menu_description, recipe_id } = row
  if (!other) {
    return [{ table, id, before: { meal_date }, after: { meal_date: day } }]
  }
  const mine = { menu_description, recipe_id }
  const theirs = {
    menu_description: other.row.menu_description,
    recipe_id: other.row.recipe_id,
  }
  return [
    { table, id, before: mine, after: theirs },
    { table, id: other.row.id, before: theirs, after: mine },
  ]
}

function reminderRow(
  { kind, row }: Extract<Changeable, { kind: 'reminder' | 'date' }>,
  { day, time }: Moment,
  today: string,
): RowChange {
  const date = kind === 'date' ? nextYearly(toIso(day, MORNING), today) : day
  return {
    table: 'reminders',
    id: row.id,
    before: { start_at: row.start_at },
    after: { start_at: toIso(date, time ?? MORNING) },
  }
}

function rowsOf(
  record: Changeable,
  moment: Moment,
  records: Changeable[],
  today: string,
): Pick<Move, 'note' | 'rows'> {
  switch (record.kind) {
    case 'reminder':
    case 'date': {
      const isRepeated = record.kind === 'reminder' && record.recurrence !== 'sekali'
      return {
        note: isRepeated ? text.forGood : null,
        rows: [reminderRow(record, moment, today)],
      }
    }
    case 'meal': {
      const other = records.find(
        (each): each is Meal =>
          each.kind === 'meal' && each.meal === record.meal && each.day === moment.day,
      )
      const note = other ? text.swapped(other.title) : null
      return { note, rows: mealRows(record, other, moment.day) }
    }
    case 'trip': {
      const { id, planned_date } = record.row
      const after = { planned_date: moment.day }
      return {
        note: null,
        rows: [{ table: 'travel_plans', id, before: { planned_date }, after }],
      }
    }
    case 'errand': {
      const { id, due_on, due_time } = record.row
      const after = { due_on: moment.day, due_time: moment.time }
      return {
        note: null,
        rows: [{ table: 'errands', id, before: { due_on, due_time }, after }],
      }
    }
    case 'fact': {
      const { id, due_on } = record.row
      const after = { due_on: moment.day }
      return {
        note: null,
        rows: [{ table: 'household_facts', id, before: { due_on }, after }],
      }
    }
    case 'shopping':
      return { note: null, rows: [] }
  }
}

export function moveRecord(
  record: Changeable,
  wish: ChangeWish,
  records: Changeable[],
  now: Date,
): Move | string {
  const today = toDateKey(now)
  const { kind, recurrence, time } = record
  const day = record.day ?? wish.toDate ?? (wish.toTime && today)
  if (!day) return text.whenMissing
  if (kind === 'reminder' && (record.row.daily_times?.length ?? 0) > 1) {
    return text.manyTimes(record.title)
  }
  const moment = movedMoment({ day, time }, wish)
  if (moment.day === record.day && moment.time === time) return text.already(record.title)
  const isPast = moment.time
    ? new Date(toIso(moment.day, moment.time)) <= now
    : moment.day < today
  if (isPast && recurrence === 'sekali') return messages.capture.timePassed
  return {
    becomes: describeWhen({ ...record, ...moment }, today),
    ...rowsOf(record, moment, records, today),
  }
}
