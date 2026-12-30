import { dayNumber, MINUTE_MS, startOfDay, writeClock } from './clock.ts'
import type { Occurrence } from './facts.ts'
import type { Message } from './message.ts'

const CATCH_UP_MS = 15 * MINUTE_MS
const DAYS_AHEAD = 7
const REMINDERS_URL = '/calendar/reminders'

export function searchWindow(now: Date): { from: string; to: string } {
  return {
    from: new Date(now.getTime() - CATCH_UP_MS).toISOString(),
    to: startOfDay(dayNumber(now) + DAYS_AHEAD + 1).toISOString(),
  }
}

export function planExact(now: Date, occurrences: Occurrence[]): Message[] {
  return occurrences
    .filter(({ is_urgent: isUrgent, occurs_at: at }) => {
      const lateness = now.getTime() - Date.parse(at)
      return isUrgent && lateness >= 0 && lateness < CATCH_UP_MS
    })
    .map(({ reminder_id: id, title, occurs_at: at }) => ({
      key: `reminder:${id}:${new Date(at).toISOString()}`,
      switch: 'exactReminders',
      who: 'jejen',
      title,
      body: `Jam ${writeClock(new Date(at))}`,
      url: REMINDERS_URL,
      from: new Date(at),
    }))
}
