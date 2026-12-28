import { useNavigate, useSearch } from '@tanstack/react-router'
import type { Tables } from '@/lib/database.types'
import { formatDay } from '@/shared/format'
import { addDays, startOfWeek, toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { PeriodNav } from '@/shared/ui/period-nav'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { FilledMenuPanel } from './filled/filled-menu-panel'
import { MealForm } from './meal-form'
import { MEAL_TYPES, type MealType } from './meal-types'
import { OrderIdeas } from './order/order-ideas'
import { useMealPlans } from './use-meals'
import { WeekStrip } from './week-strip'

const describeType = (type: MealType, plan: Tables<'meal_plans'> | undefined) =>
  plan?.filled_by_dw_at
    ? `${messages.mealTypes[type]}, ${messages.meals.filled.byDw}`
    : messages.mealTypes[type]

export function PlanPage() {
  const navigate = useNavigate()
  const { overlay, open, close } = useOverlay()
  const today = toDateKey(new Date())
  const { date = today } = useSearch({ from: '/meals/meals' })
  const weekStart = startOfWeek(date)
  const { data: plans, isError } = useMealPlans(weekStart, addDays(weekStart, 6))
  const planOf = (type: string) =>
    plans?.find((plan) => plan.meal_date === date && plan.meal_type === type)
  const openType = MEAL_TYPES.find((type) => type === overlay)

  function goTo(next: string) {
    navigate({ to: '/meals', search: { date: next }, replace: true })
  }

  return (
    <>
      <PeriodNav
        label={formatDay(date, today)}
        previous={messages.meals.previousWeek}
        next={messages.meals.nextWeek}
        onMove={(step) => goTo(addDays(date, step * 7))}
      />
      <WeekStrip
        weekStart={weekStart}
        selected={date}
        today={today}
        countOn={(day) => plans?.filter((plan) => plan.meal_date === day).length ?? 0}
        onSelect={goTo}
      />
      {isError ? (
        <div className="px-gutter pt-3">
          <LoadError />
        </div>
      ) : null}
      {plans ? (
        <ul className="pt-4">
          {MEAL_TYPES.map((type) => (
            <ListRow
              key={type}
              detail={describeType(type, planOf(type))}
              title={planOf(type)?.menu_description ?? messages.home.noMeals}
              onOpen={() => open(type)}
            />
          ))}
        </ul>
      ) : null}
      <OrderIdeas />
      <FilledMenuPanel />
      {openType ? (
        <Sheet
          open
          title={`${messages.mealTypes[openType]}, ${formatDay(date, today)}`}
          onClose={close}
        >
          <MealForm date={date} type={openType} plan={planOf(openType)} onClose={close} />
        </Sheet>
      ) : null}
    </>
  )
}
