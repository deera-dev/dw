import { useMoneyTodo } from '@/features/finance/assistant/use-assistant'
import { useMailItems } from '@/features/mail/use-mail'
import { useShopping } from '@/features/meals/shopping/use-shopping'
import { useTodayMeals } from '@/features/meals/use-meals'
import {
  useOccurrences,
  useReminders,
  useTodayReminders,
} from '@/features/reminders/use-reminders'
import { usePlans } from '@/features/travel/use-travel'
import { addDays, toDateKey, toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { comingUp } from './coming-up'
import { dayPartOf, MEAL_ORDER, MEALS_AHEAD, splitByTime } from './day-part'
import { type DayRowData, DayRows, mealRows, noMenuRow, reminderRows } from './day-row'
import { mailRows } from './mail-rows'
import { useExerciseRow } from './use-exercise-row'

const VISIT_DAYS = 14

const NO_REMINDERS: DayRowData = {
  id: 'reminders',
  label: messages.home.noRemindersLabel,
  value: messages.home.noReminders,
  link: { to: '/calendar' },
}

function shoppingRow(items: { is_done: boolean }[]): DayRowData[] {
  const left = items.filter((item) => !item.is_done).length
  if (left === 0) return []
  const { name, left: describe } = messages.meals.shopping
  return [
    {
      id: 'shopping',
      label: name,
      value: describe(left),
      link: { to: '/meals/shopping' },
    },
  ]
}

export function Today({ now }: { now: Date }) {
  const meals = useTodayMeals()
  const reminders = useTodayReminders()
  const { data: allReminders = [] } = useReminders()
  const { data: trips = [] } = usePlans()
  const { data: mailItems = [] } = useMailItems()
  const { data: todos = [] } = useMoneyTodo()
  const { items: shopping = [] } = useShopping()
  const today = toDateKey(now)
  const { data: occurrences = [] } = useOccurrences(
    toIso(addDays(today, 1)),
    toIso(addDays(today, VISIT_DAYS + 1)),
  )
  const part = dayPartOf(now)
  const exercise = useExerciseRow(part)
  if (meals.isPending || reminders.isPending) return <LoadingRows />

  const { ahead, passed } = splitByTime(reminders.data ?? [], now)
  const isPlanned = mealRows(meals.data ?? [], MEAL_ORDER).length > 0
  const asksForMenu = meals.data && !isPlanned && MEALS_AHEAD[part].length > 0
  const rows = [
    ...reminderRows(ahead, passed.length),
    ...(part === 'morning' && reminders.data?.length === 0 ? [NO_REMINDERS] : []),
    ...(asksForMenu ? [noMenuRow()] : mealRows(meals.data ?? [], MEALS_AHEAD[part])),
    ...mailRows(mailItems, today, {
      isTomorrowShown: part === 'evening',
      plannedBills: todos.flatMap((todo) => (todo.type === 'bill' ? [todo.name] : [])),
    }),
    ...shoppingRow(shopping),
    ...exercise,
    ...comingUp(
      { reminders: allReminders, trips, occurrences },
      today,
      part === 'evening',
    ),
  ]
  return (
    <>
      <DayRows label={messages.home.today} rows={rows} />
      {meals.isError || reminders.isError ? (
        <div className="px-gutter">
          <LoadError />
        </div>
      ) : null}
    </>
  )
}
