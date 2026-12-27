import { useMealPlans } from '@/features/meals/use-meals'
import { useOccurrences } from '@/features/reminders/use-reminders'
import { addDays, toDateKey, toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { LoadError } from '@/shared/ui/load-error'
import { SectionTitle } from '@/shared/ui/section-title'
import { MEAL_ORDER, splitByTime } from './day-part'
import { DayRows, mealRows, noMenuRow, reminderRows } from './day-row'

export function Tomorrow({ now }: { now: Date }) {
  const day = addDays(toDateKey(now), 1)
  const meals = useMealPlans(day, day)
  const reminders = useOccurrences(toIso(day), toIso(addDays(day, 1)))
  const onDay = reminders.data?.filter(
    ({ occurs_at: time }) => toDateKey(new Date(time)) === day,
  )
  const planned = mealRows(meals.data ?? [], MEAL_ORDER, day)
  const rows = [
    ...reminderRows(splitByTime(onDay ?? [], now).ahead, 0, day),
    ...(meals.data && planned.length === 0 ? [noMenuRow(day)] : planned),
  ]

  return (
    <section>
      <div className="px-gutter">
        <SectionTitle title={messages.home.tomorrow} />
        {meals.isError || reminders.isError ? <LoadError /> : null}
      </div>
      <DayRows label={messages.home.tomorrow} rows={rows} />
    </section>
  )
}
