import type { Addition } from './additions.ts'
import { dayNumber, daysUntil, HOUR_MS, startOfDay } from './clock.ts'
import { departureLines, departures, planDeparture } from './departure-messages.ts'
import { errandLines, planErrand } from './errand-messages.ts'
import type { Occurrence } from './facts.ts'
import { line, list } from './letter-lines.ts'
import type { PersonalFacts } from './personal-facts.ts'
import { inDays } from './planned.ts'
import { type RainHour, rainLines } from './weather.ts'

const LAST_DAYS = [3, 1, 0]
const WEEK = 7
const MOST_WEEKS_LATE = 8
const RAIN_UNTIL_HOUR = 21
const TOMORROW_FROM_HOUR = 5
const TOMORROW_UNTIL_HOUR = 11

function tripLines({ trips }: PersonalFacts, now: Date, days: number): string[] {
  return trips
    .filter(({ day, left }) => daysUntil(day, now) === days && left.length > 0)
    .map(({ destination, left }) => `Belum siap buat ke ${destination}: ${list(left)}`)
}

function isTold(days: number, remindDays: number): boolean {
  if (days < 0) return -days % WEEK === 0 && -days <= WEEK * MOST_WEEKS_LATE
  return days === remindDays || LAST_DAYS.includes(days) || days % WEEK === 0
}

function factLines({ facts }: PersonalFacts, now: Date): string[] {
  return line(
    'Perlu diurus',
    facts
      .map((fact) => ({ ...fact, days: daysUntil(fact.dueOn, now) }))
      .filter(({ days, remindDays }) => isTold(days, remindDays))
      .map(
        ({ kind, title, days }) =>
          `${kind === 'vaccination' ? 'vaksin' : title} ${inDays(days)}`,
      ),
  )
}

export function planPersonal(
  now: Date,
  personal: PersonalFacts,
  occurrences: Occurrence[],
  rain: RainHour[] = [],
): Addition {
  const leaving = departures(personal, occurrences)
  const today = dayNumber(now)
  const atHour = (day: number, hour: number) =>
    new Date(startOfDay(day).getTime() + hour * HOUR_MS)
  const tomorrow = today + 1
  return {
    messages: (person) => [
      ...leaving.flatMap((departure) => planDeparture(now, departure, rain)),
      ...personal.errands.flatMap((errand) => planErrand(now, person, errand)),
    ],
    lines: (person) => {
      const errands = errandLines(personal.errands, person, now)
      return {
        morning: [
          ...departureLines(leaving, today),
          ...rainLines(rain, now, atHour(today, RAIN_UNTIL_HOUR)),
          ...tripLines(personal, now, 0),
          ...errands.morning,
          ...(person.muted.includes('dates') ? [] : factLines(personal, now)),
        ],
        evening: [
          ...departureLines(leaving, tomorrow),
          ...rainLines(
            rain,
            atHour(tomorrow, TOMORROW_FROM_HOUR),
            atHour(tomorrow, TOMORROW_UNTIL_HOUR),
          ),
          ...tripLines(personal, now, 1),
          ...errands.evening,
        ],
      }
    },
  }
}
