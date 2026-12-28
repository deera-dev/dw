import { formatClock, formatDate, formatFarDay, formatWeekday } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Changeable } from './records'

const text = messages.chat.changes

type When = Pick<Changeable, 'kind' | 'day' | 'time' | 'recurrence' | 'meal'>

export function describeWhen(
  { kind, day, time, recurrence, meal }: When,
  today: string,
): string {
  if (kind === 'shopping') return messages.capture.shopping
  if (!day && kind === 'fact') return messages.facts.title
  if (!day) return kind === 'errand' ? messages.errands.anyDay : messages.capture.noDate
  const clock = time && messages.calendar.at(formatClock(time))
  const repeated = {
    sekali: formatFarDay(day, today),
    harian: messages.calendar.recurrences.harian,
    mingguan: text.everyWeek(formatWeekday(day)),
    bulanan: text.everyMonth(Number(day.slice(8))),
    tahunan: formatDate(day),
  }[recurrence]
  return [repeated, clock, meal && text.meals[meal]].filter(Boolean).join(', ')
}
