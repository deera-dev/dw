import { dayNumber, MINUTE_MS, startOfDay, writeClock } from './clock.ts'
import type { Occurrence } from './facts.ts'
import type { Message } from './message.ts'
import { inDays, type Planned } from './planned.ts'

const CATCH_UP_MS = 15 * MINUTE_MS
const DAYS_AHEAD = 7
const DATE_DAYS = [DAYS_AHEAD, 1, 0]
const IMPORTANT_DATE = 'tanggal_penting'
const APPOINTMENT = 'kontrol_dokter'
const VACCINATION = /\b(?:vaksin|imunisasi)/i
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

const isDate = ({ category, title }: Occurrence) =>
  category === IMPORTANT_DATE || category === APPOINTMENT || VACCINATION.test(title)

export function planDates(now: Date, occurrences: Occurrence[]): Planned[] {
  return occurrences
    .filter(isDate)
    .flatMap(({ reminder_id: id, title, occurs_at: at }) => {
      const day = dayNumber(new Date(at))
      const days = day - dayNumber(now)
      if (!DATE_DAYS.includes(days)) return []
      return [
        {
          key: `date:${id}:${day}:${days}`,
          switch: 'dates',
          who: 'jejen',
          title,
          body: `${inDays(days).replace(/^./, (letter) => letter.toUpperCase())}.`,
          url: '/calendar',
          hour: 8,
          until: 20,
        },
      ]
    })
}

export function planSummary(now: Date, occurrences: Occurrence[]): Planned[] {
  const today = dayNumber(now)
  const linesOf = (day: number) =>
    [...occurrences]
      .filter((each) => !isDate(each) && dayNumber(new Date(each.occurs_at)) === day)
      .sort((a, b) => Date.parse(a.occurs_at) - Date.parse(b.occurs_at))
      .map(({ title, occurs_at: at }) => `${writeClock(new Date(at))} ${title}`)
  const summary = (
    title: string,
    day: number,
    hour: number,
    until: number,
  ): Planned[] => {
    const lines = linesOf(day)
    if (lines.length === 0) return []
    return [
      {
        key: `summary:${today}:${hour}`,
        switch: 'summary',
        who: 'jejen',
        title,
        body: lines.slice(0, 8).join('\n'),
        url: REMINDERS_URL,
        hour,
        until,
      },
    ]
  }
  return [
    ...summary('Buat hari ini', today, 7, 10),
    ...summary('Buat besok', today + 1, 20, 23),
  ]
}
