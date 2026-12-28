import type { MealSlot } from '@/features/capture/read-change'
import { type Errand, fetchErrands } from '@/features/errands/api'
import { openErrands } from '@/features/errands/errand'
import { type Fact, fetchFacts } from '@/features/facts/api'
import { fetchMealPlans } from '@/features/meals/api'
import type { ListItem } from '@/features/meals/shopping/list'
import { loadShoppingList } from '@/features/meals/shopping/load-list'
import { fetchReminders } from '@/features/reminders/api'
import { IMPORTANT_DATE } from '@/features/reminders/reminder-values'
import { fetchPlans } from '@/features/travel/api'
import type { Tables } from '@/lib/database.types'
import { addDays, nextYearly, toDateKey } from '@/shared/local-date'

export type Recurrence = 'sekali' | 'harian' | 'mingguan' | 'bulanan' | 'tahunan'

type Source =
  | { kind: 'reminder' | 'date'; row: Tables<'reminders'> }
  | { kind: 'meal'; row: Tables<'meal_plans'> }
  | { kind: 'shopping'; row: ListItem }
  | { kind: 'trip'; row: Tables<'travel_plans'> }
  | { kind: 'errand'; row: Errand }
  | { kind: 'fact'; row: Fact }

export type Changeable = Source & {
  title: string
  day: string | null
  time: string | null
  recurrence: Recurrence
  meal: MealSlot | null
}

const DAYS_BACK = 1
const DAYS_AHEAD = 31
const PLANNED = 'rencana'

const once = { time: null, recurrence: 'sekali', meal: null } as const

function clockOf(date: Date): string {
  return date.toTimeString().slice(0, 5)
}

function fromReminder(row: Tables<'reminders'>, today: string): Changeable[] {
  const start = new Date(row.start_at)
  const day = toDateKey(start)
  const recurrence = row.recurrence as Recurrence
  if (recurrence === 'sekali' && day < today) return []
  const isDate = row.category === IMPORTANT_DATE
  return [
    {
      ...once,
      kind: isDate ? 'date' : 'reminder',
      title: row.title,
      day: recurrence === 'tahunan' ? nextYearly(row.start_at, today) : day,
      time: isDate ? null : clockOf(start),
      recurrence,
      row,
    },
  ]
}

type Rows = {
  reminders?: Tables<'reminders'>[]
  meals?: Tables<'meal_plans'>[]
  shopping?: ListItem[]
  trips?: Tables<'travel_plans'>[]
  errands?: Errand[]
  facts?: Fact[]
}

export async function loadChangeable(now: Date): Promise<Changeable[]> {
  const today = toDateKey(now)
  const [reminders, meals, shopping, trips, errands, facts] = await Promise.all([
    fetchReminders(),
    fetchMealPlans(addDays(today, -DAYS_BACK), addDays(today, DAYS_AHEAD)),
    loadShoppingList(),
    fetchPlans(),
    fetchErrands(),
    fetchFacts(),
  ])
  return toChangeable({ reminders, meals, shopping, trips, errands, facts }, today)
}

export function toChangeable(rows: Rows, today: string): Changeable[] {
  const { reminders = [], meals = [], shopping = [], trips = [] } = rows
  const { errands = [], facts = [] } = rows
  return [
    ...reminders.flatMap((row) => fromReminder(row, today)),
    ...meals.map((row) => ({
      ...once,
      kind: 'meal' as const,
      title: row.menu_description,
      day: row.meal_date,
      meal: row.meal_type as MealSlot,
      row,
    })),
    ...shopping
      .filter((row) => !row.is_done)
      .map((row) => ({
        ...once,
        kind: 'shopping' as const,
        title: row.title,
        day: null,
        row,
      })),
    ...trips
      .filter(({ status }) => status === PLANNED)
      .map((row) => ({
        ...once,
        kind: 'trip' as const,
        title: row.destination,
        day: row.planned_date,
        row,
      })),
    ...openErrands(errands).map((row) => ({
      ...once,
      kind: 'errand' as const,
      title: row.title,
      day: row.due_on,
      time: row.due_time?.slice(0, 5) ?? null,
      row,
    })),
    ...facts.map((row) => ({
      ...once,
      kind: 'fact' as const,
      title: row.title,
      day: row.due_on,
      row,
    })),
  ]
}
