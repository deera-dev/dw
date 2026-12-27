import { useTodayMeals } from '@/features/meals/use-meals'
import { useReminders, useTodayReminders } from '@/features/reminders/use-reminders'
import { usePlans } from '@/features/travel/use-travel'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { comingUp } from './coming-up'
import { dayPartOf, MEAL_ORDER, MEALS_AHEAD, splitByTime } from './day-part'
import { type DayRowData, DayRows, mealRows, noMenuRow, reminderRows } from './day-row'

const NO_REMINDERS: DayRowData = {
  id: 'reminders',
  label: messages.home.noRemindersLabel,
  value: messages.home.noReminders,
  link: { to: '/calendar' },
}

export function Today({ now }: { now: Date }) {
  const meals = useTodayMeals()
  const reminders = useTodayReminders()
  const { data: allReminders = [] } = useReminders()
  const { data: trips = [] } = usePlans()
  const part = dayPartOf(now)
  if (meals.isPending || reminders.isPending) return <LoadingRows />

  const { ahead, passed } = splitByTime(reminders.data ?? [], now)
  const isPlanned = mealRows(meals.data ?? [], MEAL_ORDER).length > 0
  const asksForMenu = meals.data && !isPlanned && MEALS_AHEAD[part].length > 0
  const rows = [
    ...reminderRows(ahead, passed.length),
    ...(part === 'morning' && reminders.data?.length === 0 ? [NO_REMINDERS] : []),
    ...(asksForMenu ? [noMenuRow()] : mealRows(meals.data ?? [], MEALS_AHEAD[part])),
    ...comingUp(allReminders, trips, toDateKey(now)),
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
