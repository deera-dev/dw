import { nextYearly, toDateKey, toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { IMPORTANT_DATE, type Reminder } from './reminder-values'

export const MORNING = '08:00'

export type KnownDate = { title: string; next: string }

const dayOfYear = (dateKey: string) => dateKey.slice(5)

export function missingDates(
  people: Person[],
  reminders: Reminder[],
  today: string,
): KnownDate[] {
  const saved = new Set(
    reminders
      .filter(({ category }) => category === IMPORTANT_DATE)
      .map((reminder) => dayOfYear(toDateKey(new Date(reminder.start_at)))),
  )
  const wedding = people.find(({ profile }) => profile.marriage_date)?.profile
  const known = [
    ...people.map(({ name, profile }) => ({
      title: messages.calendar.birthday(name),
      date: profile.birth_date,
    })),
    { title: messages.calendar.wedding, date: wedding?.marriage_date ?? null },
  ]
  return known.flatMap(({ title, date }) =>
    date && !saved.has(dayOfYear(date))
      ? [{ title, next: nextYearly(toIso(date, MORNING), today) }]
      : [],
  )
}

export function toYearlyRow({ title, next }: KnownDate, userId: string) {
  return {
    title,
    start_at: toIso(next, MORNING),
    created_by: userId,
    category: IMPORTANT_DATE,
    recurrence: 'tahunan',
    is_urgent: false,
  }
}
