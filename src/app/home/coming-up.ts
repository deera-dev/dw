import { IMPORTANT_DATE } from '@/features/reminders/reminder-values'
import { daysBetween, nextYearly, toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { DayRowData } from './day-row'

const DAYS_AHEAD = 14
const DATE_DAYS_AHEAD = 30
const MOST = 3
const VISITS = ['kontrol_dokter', 'cek_kesehatan']

type Reminder = {
  id: string
  title: string
  category: string | null
  start_at: string
}

type Trip = {
  id: string
  destination: string
  planned_date: string | null
  status: string
}

type Occurrence = {
  reminder_id: string
  title: string
  category: string
  occurs_at: string
}

type Coming = { days: number; id: string; value: string; link: DayRowData['link'] }

type ComingFrom = {
  reminders: Reminder[]
  trips: Trip[]
  occurrences: Occurrence[]
}

function nextVisits(occurrences: Occurrence[], today: string): Coming[] {
  const seen = new Set<string>()
  return occurrences
    .filter(({ category }) => VISITS.includes(category))
    .toSorted((a, b) => a.occurs_at.localeCompare(b.occurs_at))
    .flatMap(({ reminder_id: id, title, occurs_at: time }) => {
      const day = toDateKey(new Date(time))
      if (day <= today || seen.has(id)) return []
      seen.add(id)
      const link = { to: '/calendar', search: { date: day } } as const
      return [{ id: `visit-${id}`, value: title, days: daysBetween(today, day), link }]
    })
}

export function comingUp(
  { reminders, trips, occurrences }: ComingFrom,
  today: string,
  isTomorrowShown = false,
): DayRowData[] {
  const dates: Coming[] = reminders
    .filter(({ category }) => category === IMPORTANT_DATE)
    .map(({ id, title, start_at: startAt }) => ({
      id,
      value: title,
      days: daysBetween(today, nextYearly(startAt, today)),
      link: { to: '/calendar/dates' as const, state: { overlay: id } },
    }))
    .filter(({ days }) => days <= DATE_DAYS_AHEAD)
  const journeys: Coming[] = trips.flatMap(({ id, destination, planned_date, status }) =>
    planned_date && status === 'rencana'
      ? [
          {
            id,
            value: destination,
            days: daysBetween(today, planned_date),
            link: { to: '/travel/$planId', params: { planId: id } },
          },
        ]
      : [],
  )
  const soon = [...nextVisits(occurrences, today), ...journeys].filter(
    ({ days }) => days <= DAYS_AHEAD,
  )
  const isListed = ({ days, link }: Coming) =>
    isTomorrowShown && days === 1 && link.to !== '/travel/$planId'
  return [...dates, ...soon]
    .filter((coming) => coming.days > 0 && !isListed(coming))
    .sort((a, b) => a.days - b.days)
    .slice(0, MOST)
    .map(({ days, ...row }) => ({ ...row, label: messages.calendar.daysLeft(days) }))
}
