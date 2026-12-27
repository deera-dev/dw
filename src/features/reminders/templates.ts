import { messages } from '@/shared/messages'
import { guessCategory } from '@/shared/reminder-category'
import {
  IMPORTANT_DATE,
  type Recurrence,
  type Reminder,
  type ReminderValues,
  valuesOf,
} from './reminder-values'

const text = messages.calendar.templates
const MOST_PICKS = 6

const COMMON: { title: string; recurrence: Recurrence }[] = [
  { title: text.electricity, recurrence: 'bulanan' },
  { title: text.internet, recurrence: 'bulanan' },
  { title: text.vitamin, recurrence: 'harian' },
  { title: text.weighIn, recurrence: 'mingguan' },
  { title: text.trash, recurrence: 'harian' },
]

export type Template = { title: string; values: Partial<ReminderValues> }

export function reminderTemplates(reminders: Reminder[], now: Date): Template[] {
  const own = reminders.filter(({ category }) => category !== IMPORTANT_DATE)
  const isOver = (reminder: Reminder) =>
    reminder.recurrence === 'sekali' && Date.parse(reminder.start_at) < now.getTime()
  const used = own
    .filter(isOver)
    .sort((a, b) => b.start_at.localeCompare(a.start_at))
    .map((reminder) => {
      const { title, category, times, isUrgent } = valuesOf(reminder)
      return { title, values: { title, category, times, isUrgent } }
    })
  const common = COMMON.map(({ title, recurrence }) => ({
    title,
    values: { title, recurrence, category: guessCategory(title) },
  }))
  const taken = new Set(
    own.filter((reminder) => !isOver(reminder)).map(({ title }) => title.toLowerCase()),
  )
  return [...used, ...common]
    .filter(({ title }) => {
      const key = title.toLowerCase()
      if (taken.has(key)) return false
      taken.add(key)
      return true
    })
    .slice(0, MOST_PICKS)
}
