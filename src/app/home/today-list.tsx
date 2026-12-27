import { Link } from '@tanstack/react-router'
import { useTodayMeals } from '@/features/meals/use-meals'
import { useTodayReminders } from '@/features/reminders/use-reminders'
import { formatTime } from '@/shared/format'
import { messages } from '@/shared/messages'
import { LIST_ITEM, ROW } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'

const MEAL_ORDER = ['sarapan', 'siang', 'malam'] as const

type Detail = { id: string; label: string; value: string; overlay?: string }

type Meals = ReturnType<typeof useTodayMeals>['data']
type Reminders = ReturnType<typeof useTodayReminders>['data']

function mealDetails(meals: Meals): Detail[] {
  if (!meals) return []
  const planned = MEAL_ORDER.flatMap((type) => {
    const menu = meals.find((meal) => meal.meal_type === type)?.menu_description
    return menu
      ? [{ id: type, label: messages.mealTypes[type], value: menu, overlay: type }]
      : []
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

function TodayRow({ detail, to }: { detail: Detail; to: '/meals' | '/calendar' }) {
  return (
    <li className={LIST_ITEM}>
      <Link
        to={to}
        state={detail.overlay ? { overlay: detail.overlay } : {}}
        className={`${ROW} justify-between active:bg-raised`}
      >
        <span className="text-muted">{detail.label}</span>{' '}
        <span className="min-w-0 break-words text-right font-bold">{detail.value}</span>
      </Link>
    </li>
  )
}

export function TodayList() {
  const meals = useTodayMeals()
  const reminders = useTodayReminders()

  return (
    <section aria-label={messages.home.today}>
      <ul>
        {reminderDetails(reminders.data).map((detail) => (
          <TodayRow key={detail.id} detail={detail} to="/calendar" />
        ))}
        {mealDetails(meals.data).map((detail) => (
          <TodayRow key={detail.id} detail={detail} to="/meals" />
        ))}
      </ul>
      {meals.isError || reminders.isError ? (
        <div className="px-gutter">
          <LoadError />
        </div>
      ) : null}
    </section>
  )
}
