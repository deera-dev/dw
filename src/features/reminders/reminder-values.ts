import type { Tables, TablesInsert } from '@/lib/database.types'
import { formatClock, formatTime } from '@/shared/format'
import { toDateKey, toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { readThings } from '@/shared/outing'

export type Reminder = Tables<'reminders'>

export const IMPORTANT_DATE = 'tanggal_penting'
export const CATEGORIES = [
  'umum',
  'obat',
  'tagihan',
  IMPORTANT_DATE,
  'cek_kesehatan',
  'kontrol_dokter',
] as const
export const RECURRENCES = ['sekali', 'harian', 'mingguan', 'bulanan', 'tahunan'] as const

export type Category = (typeof CATEGORIES)[number]
export type Recurrence = (typeof RECURRENCES)[number]

export type TimeEntry = { id: number; clock: string }

export type ReminderValues = {
  title: string
  category: Category
  recurrence: Recurrence
  date: string
  times: TimeEntry[]
  isUrgent: boolean
  place: string
  travel: number | null
  bring: string
}

function toClock(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function toEntries(clocks: string[]): TimeEntry[] {
  return clocks.map((clock, id) => ({ id, clock }))
}

export function emptyValues(now: Date): ReminderValues {
  const nextHour = new Date(now)
  nextHour.setHours(now.getHours() + 1, 0, 0, 0)
  return {
    title: '',
    category: 'umum',
    recurrence: 'sekali',
    date: toDateKey(nextHour),
    times: toEntries([toClock(nextHour)]),
    isUrgent: true,
    place: '',
    travel: null,
    bring: '',
  }
}

export function valuesOf(reminder: Reminder): ReminderValues {
  const start = new Date(reminder.start_at)
  const dailyTimes = reminder.daily_times?.map((time) => time.slice(0, 5)) ?? []
  return {
    title: reminder.title,
    category: reminder.category as Category,
    recurrence: reminder.recurrence as Recurrence,
    date: toDateKey(start),
    times: toEntries(dailyTimes.length > 0 ? dailyTimes : [toClock(start)]),
    isUrgent: reminder.is_urgent,
    place: reminder.place ?? '',
    travel: reminder.travel_minutes ?? null,
    bring: reminder.bring?.join(', ') ?? '',
  }
}

export function findProblem(values: ReminderValues): string | null {
  if (!values.title.trim()) return messages.calendar.titleMissing
  if (!values.date) return messages.calendar.dateMissing
  if (values.times.some(({ clock }) => !clock)) return messages.calendar.timeMissing
  return null
}

export function toRow(
  values: ReminderValues,
): Omit<TablesInsert<'reminders'>, 'created_by'> {
  const isDaily = values.recurrence === 'harian'
  const place = values.place.trim()
  const clocks = values.times.map(({ clock }) => clock)
  const times = isDaily ? [...new Set(clocks)].sort() : clocks.slice(0, 1)
  return {
    title: values.title.trim(),
    category: values.category,
    recurrence: values.recurrence,
    start_at: toIso(values.date, times[0]),
    daily_times: isDaily && times.length > 1 ? times : null,
    is_urgent: values.isUrgent,
    place: place || null,
    travel_minutes: place ? values.travel : null,
    bring: readThings(values.bring),
  }
}

export function describeSchedule(reminder: Reminder): string {
  const { times } = valuesOf(reminder)
  const clock =
    times.length > 1
      ? times.map(({ clock: time }) => formatClock(time)).join(', ')
      : formatTime(reminder.start_at)
  const recurrence = messages.calendar.recurrences[reminder.recurrence as Recurrence]
  return `${recurrence}, ${messages.calendar.at(clock)}`
}
