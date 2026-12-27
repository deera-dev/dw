import { Link, type LinkProps } from '@tanstack/react-router'
import { formatTime } from '@/shared/format'
import { messages } from '@/shared/messages'
import { LIST_ITEM, ROW } from '@/shared/ui/list-row'
import type { MealType } from './day-part'

export type DayRowData = {
  id: string
  label: string
  value: string
  link: Pick<LinkProps, 'to' | 'params' | 'search' | 'state'>
}

type Reminder = { reminder_id: string; occurs_at: string; title: string }
type Meal = { meal_type: string | null; menu_description: string | null }

const MOST_REMINDERS = 3

export function reminderRows(
  reminders: Reminder[],
  passed: number,
  date?: string,
): DayRowData[] {
  const link = { to: '/calendar', search: date ? { date } : {} } as const
  const shown = reminders.slice(0, MOST_REMINDERS)
  const others = messages.home.otherReminders(reminders.length - shown.length, passed)
  return [
    ...shown.map(({ reminder_id: id, occurs_at: time, title }) => ({
      id: `${id}-${time}`,
      label: formatTime(time),
      value: title,
      link,
    })),
    ...(others
      ? [{ id: 'others', label: messages.home.noRemindersLabel, value: others, link }]
      : []),
  ]
}

export function menuOf(meals: Meal[], type: MealType): string | null {
  return meals.find((meal) => meal.meal_type === type)?.menu_description ?? null
}

export function mealRows(
  meals: Meal[],
  types: readonly MealType[],
  date?: string,
): DayRowData[] {
  const search = date ? { date } : {}
  return types.flatMap((type) => {
    const menu = menuOf(meals, type)
    const link = { to: '/meals', search, state: { overlay: type } } as const
    return menu ? [{ id: type, label: messages.mealTypes[type], value: menu, link }] : []
  })
}

export function noMenuRow(date?: string): DayRowData {
  return {
    id: 'meals',
    label: messages.home.noMealsLabel,
    value: messages.home.noMeals,
    link: { to: '/meals', search: date ? { date } : {} },
  }
}

export function DayRows({ label, rows }: { label: string; rows: DayRowData[] }) {
  if (rows.length === 0) return null
  return (
    <ul aria-label={label}>
      {rows.map(({ id, label: name, value, link }) => (
        <li key={id} className={LIST_ITEM}>
          <Link {...link} className={`${ROW} justify-between active:bg-raised`}>
            <span className="shrink-0 text-muted">{name}</span>{' '}
            <span className="min-w-0 break-words text-right font-bold">{value}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
