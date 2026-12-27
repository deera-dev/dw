import { IMPORTANT_DATE } from '@/features/reminders/reminder-values'
import { daysBetween, nextYearly } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { DayRowData } from './day-row'

const DAYS_AHEAD = 14
const MOST = 2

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

type Coming = { days: number; id: string; value: string; link: DayRowData['link'] }

export function comingUp(
  reminders: Reminder[],
  trips: Trip[],
  today: string,
): DayRowData[] {
  const dates: Coming[] = reminders
    .filter(({ category }) => category === IMPORTANT_DATE)
    .map(({ id, title, start_at: startAt }) => ({
      id,
      value: title,
      days: daysBetween(today, nextYearly(startAt, today)),
      link: { to: '/calendar/dates', state: { overlay: id } },
    }))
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
  return [...dates, ...journeys]
    .filter(({ days }) => days > 0 && days <= DAYS_AHEAD)
    .sort((a, b) => a.days - b.days)
    .slice(0, MOST)
    .map(({ days, ...row }) => ({ ...row, label: messages.calendar.daysLeft(days) }))
}
