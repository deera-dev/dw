import { dayNumber, MINUTE_MS, writeClock } from './clock.ts'
import type { Occurrence } from './facts.ts'
import { line, list } from './letter-lines.ts'
import type { Message } from './message.ts'
import type { Outing, PersonalFacts } from './personal-facts.ts'
import { type RainHour, rainOnTheWay } from './weather.ts'

const HEADS_UP_MS = 15 * MINUTE_MS
const HEALTH = ['kontrol_dokter', 'cek_kesehatan', 'obat']

type Departure = {
  outing: Outing
  occurrence: Occurrence
  leavesAt: Date | null
  isPrivate: boolean
}

export function departures(
  { outings }: PersonalFacts,
  occurrences: Occurrence[],
): Departure[] {
  return occurrences.flatMap((occurrence) => {
    const outing = outings.find((each) => each.reminderId === occurrence.reminder_id)
    if (!outing) return []
    const startsAt = Date.parse(occurrence.occurs_at)
    const { travelMinutes } = outing
    const leavesAt =
      travelMinutes === null ? null : new Date(startsAt - travelMinutes * MINUTE_MS)
    return [
      { outing, occurrence, leavesAt, isPrivate: HEALTH.includes(occurrence.category) },
    ]
  })
}

export function isLeavingSoon(now: Date, { leavesAt }: Departure): boolean {
  return (
    leavesAt !== null &&
    now < leavesAt &&
    now.getTime() >= leavesAt.getTime() - HEADS_UP_MS
  )
}

export function planDeparture(
  now: Date,
  departure: Departure,
  rain: RainHour[] = [],
): Message[] {
  const { outing, occurrence, leavesAt, isPrivate } = departure
  if (!leavesAt || !isLeavingSoon(now, departure)) return []
  const from = new Date(leavesAt.getTime() - HEADS_UP_MS)
  const { place, bring } = outing
  const at = `${occurrence.title} jam ${writeClock(new Date(occurrence.occurs_at))}`
  const things = isPrivate ? 'Bawaannya ada di DW.' : `Bawa: ${list(bring)}.`
  return [
    {
      key: `departure:${occurrence.reminder_id}:${leavesAt.toISOString()}`,
      switch: 'exactReminders',
      who: 'jejen',
      title: `Berangkat jam ${writeClock(leavesAt)}`,
      body: [
        place && !isPrivate ? `${at} di ${place}.` : `${at}.`,
        ...(bring.length > 0 ? [things] : []),
        ...rainOnTheWay(rain, leavesAt, new Date(occurrence.occurs_at)),
      ].join('\n'),
      url: '/calendar',
      from,
    },
  ]
}

export function departureLines(all: Departure[], day: number): string[] {
  return all
    .filter(({ occurrence }) => dayNumber(new Date(occurrence.occurs_at)) === day)
    .flatMap(({ outing: { place, bring }, occurrence, leavesAt, isPrivate }) => {
      const where = place && !isPrivate ? `ke ${place}` : `buat ${occurrence.title}`
      return [
        ...(leavesAt ? [`Berangkat: jam ${writeClock(leavesAt)} ${where}`] : []),
        ...(isPrivate ? [] : line('Bawa', bring)),
      ]
    })
}
