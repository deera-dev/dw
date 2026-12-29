import type { ChangeableKind, ChangeWish } from '@/features/capture/read-change'
import { hasDate } from '@/shared/household-fact'
import { resemblesText } from '@/shared/match-text'
import type { Changeable } from './records'

const CAN_BE_DONE: ChangeableKind[] = ['shopping', 'errand', 'fact']

const isNamed = (title: string, what: string) =>
  title.trim().toLowerCase() === what.trim().toLowerCase()

const weekdayOf = (day: string) => new Date(`${day}T00:00:00`).getDay()

function isOn({ day, recurrence }: Changeable, wanted: string): boolean {
  if (!day) return false
  switch (recurrence) {
    case 'harian':
      return true
    case 'mingguan':
      return weekdayOf(day) === weekdayOf(wanted)
    case 'bulanan':
      return day.slice(8) === wanted.slice(8)
    default:
      return day === wanted
  }
}

export function findChangeable(wish: ChangeWish, records: Changeable[]): Changeable[] {
  const { what, kind, meal, onDay, action } = wish
  const isTimed = wish.toTime !== null || (wish.shift && 'minutes' in wish.shift)
  const found = records.filter(
    (record) =>
      (!kind || record.kind === kind) &&
      (!meal || record.meal === meal) &&
      (!onDay || isOn(record, onDay)) &&
      (action !== 'done' || CAN_BE_DONE.includes(record.kind)) &&
      (action !== 'change' || record.kind !== 'shopping') &&
      (!isTimed || record.time !== null || record.kind === 'errand') &&
      (action !== 'done' || record.kind !== 'fact' || hasDate(record.row.kind)) &&
      (!what || resemblesText(record.title, what)),
  )
  const exact = found.filter(({ title }) => isNamed(title, what))
  return exact.length > 0 ? exact : found
}
