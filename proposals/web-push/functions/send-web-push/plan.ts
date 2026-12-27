export type Occurrence = {
  reminder_id: string
  title: string
  category: string
  is_urgent: boolean
  occurs_at: string
}

export type PlannedMessage = {
  key: string
  audience: 'notify_urgent' | 'notify_digest'
  title: string
  body: string
  url: string
}

const MINUTE_MS = 60_000
const DAY_MS = 24 * 60 * MINUTE_MS
const JAKARTA_OFFSET_MS = 7 * 60 * MINUTE_MS
const CATCH_UP_MS = 15 * MINUTE_MS
const DAYS_AHEAD = 7
const MORNING_HOUR = 7
const EVENING_HOUR = 20
const IMPORTANT_DATE = 'tanggal_penting'
const REMINDERS_URL = '/calendar/reminders'

function toJakarta(time: Date): Date {
  return new Date(time.getTime() + JAKARTA_OFFSET_MS)
}

function dayNumber(time: Date): number {
  return Math.floor(toJakarta(time).getTime() / DAY_MS)
}

function writeClock(time: Date): string {
  return toJakarta(time).toISOString().slice(11, 16).replace(':', '.')
}

export function searchWindow(now: Date): { from: string; to: string } {
  return {
    from: new Date(now.getTime() - CATCH_UP_MS).toISOString(),
    to: new Date(
      (dayNumber(now) + DAYS_AHEAD + 1) * DAY_MS - JAKARTA_OFFSET_MS,
    ).toISOString(),
  }
}

function planUrgent(now: Date, occurrences: Occurrence[]): PlannedMessage[] {
  return occurrences
    .filter(({ is_urgent: isUrgent, occurs_at: at }) => {
      const lateness = now.getTime() - Date.parse(at)
      return isUrgent && lateness >= 0 && lateness < CATCH_UP_MS
    })
    .map(({ reminder_id: id, title, occurs_at: at }) => ({
      key: `reminder:${id}:${new Date(at).toISOString()}`,
      audience: 'notify_urgent',
      title,
      body: `Jam ${writeClock(new Date(at))}`,
      url: REMINDERS_URL,
    }))
}

function describeImportantDate(title: string, daysLeft: number): string | null {
  if (daysLeft === 0) return `${title}, hari ini`
  if (daysLeft === 1) return `${title}, besok`
  return daysLeft === DAYS_AHEAD ? `${title}, seminggu lagi` : null
}

function planDigest(now: Date, occurrences: Occurrence[]): PlannedMessage[] {
  const sinceMidnight = toJakarta(now).getTime() % DAY_MS
  const hour = [MORNING_HOUR, EVENING_HOUR].find((start) => {
    const lateness = sinceMidnight - start * 60 * MINUTE_MS
    return lateness >= 0 && lateness < CATCH_UP_MS
  })
  if (hour === undefined) return []

  const today = dayNumber(now)
  const isMorning = hour === MORNING_HOUR
  const wantedDay = isMorning ? today : today + 1
  const lines = [...occurrences]
    .sort((a, b) => Date.parse(a.occurs_at) - Date.parse(b.occurs_at))
    .flatMap(({ title, category, is_urgent: isUrgent, occurs_at: at }) => {
      const day = dayNumber(new Date(at))
      if (category === IMPORTANT_DATE) {
        const line = describeImportantDate(title, day - today)
        return line && (isMorning || day === wantedDay) ? [line] : []
      }
      if (isUrgent || day !== wantedDay) return []
      return [`${writeClock(new Date(at))} ${title}`]
    })
  if (lines.length === 0) return []

  return [
    {
      key: `digest:${today}:${hour}`,
      audience: 'notify_digest',
      title: isMorning ? 'Buat hari ini' : 'Buat besok',
      body: lines.join('\n'),
      url: REMINDERS_URL,
    },
  ]
}

export function planMessages(now: Date, occurrences: Occurrence[]): PlannedMessage[] {
  return [...planUrgent(now, occurrences), ...planDigest(now, occurrences)]
}
