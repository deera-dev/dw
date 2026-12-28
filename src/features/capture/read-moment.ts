import { addDays, toDateKey } from '@/shared/local-date'
import { readDay, type SpokenDay } from './read-day'
import { readTime, type SpokenTime } from './read-time'

type Moment = {
  date: string | null
  time: string | null
  otherTime: string | null
  recurrence: SpokenDay['recurrence']
  rest: string
}

const NO_TIME = { time: null, otherTime: null }

function clockOf(date: Date): string {
  return date.toTimeString().slice(0, 5)
}

function stillAhead({ time, otherTime }: SpokenTime, now: string) {
  const [first, second = null] = [time, otherTime].filter((clock) => clock && clock > now)
  return first ? { time: first, otherTime: second } : { time, otherTime }
}

export function readMoment(text: string, now: Date): Moment | null {
  const today = toDateKey(now)
  const spokenTime = readTime(text)
  if (!spokenTime && /\bjam\b/.test(text)) return null
  const { date, recurrence, rest } = readDay(spokenTime?.rest ?? text, today)
  if (!spokenTime) return { date, ...NO_TIME, recurrence, rest }
  const clock = clockOf(now)
  const mayBeToday = recurrence === 'sekali' && (date === null || date === today)
  const { time, otherTime } = mayBeToday ? stillAhead(spokenTime, clock) : spokenTime
  const isPast = mayBeToday && time <= clock
  if (isPast && date === today) return null
  return {
    date: date ?? (isPast ? addDays(today, 1) : today),
    time,
    otherTime,
    recurrence,
    rest,
  }
}
