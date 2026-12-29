import { formatTime } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Reminder } from './reminder-values'

const text = messages.calendar.outing
const MINUTE_MS = 60_000

type Occurrence = { reminder_id: string; occurs_at: string; title: string }

export type ComingOuting = {
  key: string
  reminder: Reminder
  startsAt: string
  leavesAt: string | null
}

export function comingOutings(
  occurrences: Occurrence[],
  reminders: Reminder[],
  now: Date,
): ComingOuting[] {
  return occurrences.flatMap(({ reminder_id: id, occurs_at: startsAt }) => {
    const reminder = reminders.find((each) => each.id === id)
    const isGoing =
      reminder && (reminder.place || reminder.travel_minutes || reminder.bring?.length)
    if (!reminder || !isGoing || Date.parse(startsAt) <= now.getTime()) return []
    const minutes = reminder.travel_minutes
    const leavesAt = minutes
      ? new Date(Date.parse(startsAt) - minutes * MINUTE_MS).toISOString()
      : null
    return [{ key: `${id}-${startsAt}`, reminder, startsAt, leavesAt }]
  })
}

export function describeOuting({ reminder, leavesAt }: ComingOuting): string[] {
  const { place, bring } = reminder
  const leaving = leavesAt
    ? text.leave(formatTime(leavesAt), place)
    : place && text.at(place)
  return [leaving, bring?.length ? text.things(bring.join(', ')) : null].flatMap(
    (line) => line || [],
  )
}
