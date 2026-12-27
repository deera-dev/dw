import { useTodayMeals } from '@/features/meals/use-today-meals'
import { useTodayReminders } from '@/features/reminders/use-today-reminders'
import { formatTime } from '@/shared/format'
import { messages } from '@/shared/messages'
import { type Detail, DetailList } from '@/shared/ui/detail-list'
import { LoadError } from '@/shared/ui/load-error'
import { SectionTitle } from '@/shared/ui/section-title'

const MEAL_ORDER = ['sarapan', 'siang', 'malam'] as const

type Meals = ReturnType<typeof useTodayMeals>['data']
type Reminders = ReturnType<typeof useTodayReminders>['data']

function mealDetails(meals: Meals): Detail[] {
  if (!meals) return []
  const planned = MEAL_ORDER.flatMap((type) => {
    const menu = meals.find((meal) => meal.meal_type === type)?.menu_description
    return menu ? [{ id: type, label: messages.mealTypes[type], value: menu }] : []
  })
  if (planned.length > 0) return planned
  return [
    { id: 'meals', label: messages.home.noMealsLabel, value: messages.home.noMeals },
  ]
}

function reminderDetails(reminders: Reminders): Detail[] {
  if (!reminders) return []
  if (reminders.length === 0) {
    return [
      {
        id: 'reminders',
        label: messages.home.noRemindersLabel,
        value: messages.home.noReminders,
      },
    ]
  }
  return reminders.map(({ reminder_id: id, occurs_at: time, title }) => ({
    id: `${id}-${time}`,
    label: formatTime(time),
    value: title,
  }))
}

export function TodayList() {
  const meals = useTodayMeals()
  const reminders = useTodayReminders()

  return (
    <section>
      <SectionTitle title={messages.home.today} />
      <DetailList
        details={[...mealDetails(meals.data), ...reminderDetails(reminders.data)]}
      />
      {meals.isError || reminders.isError ? <LoadError /> : null}
    </section>
  )
}
