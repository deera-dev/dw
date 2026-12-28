import { describeError } from '@/shared/describe-error'
import { formatDay } from '@/shared/format'
import { groupByDay } from '@/shared/group-by-day'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { MEAL_TYPES } from '../meal-types'
import { StarterDishes } from './starter-dishes'
import {
  useFilledMeals,
  useMenuAutomation,
  useMenuFilling,
  useSwapMeal,
} from './use-filled-menu'

const text = messages.meals.filled

const typeOf = (type: string) => MEAL_TYPES.find((known) => known === type) ?? 'malam'

export function FilledMenuPanel() {
  const { data: automation } = useMenuAutomation()
  const meals = useFilledMeals()
  const swap = useSwapMeal()
  const filling = useMenuFilling()
  if (!automation) return null
  if (automation.status === 'needs_dishes') {
    return <StarterDishes needed={automation.needed} />
  }
  const isOff = automation.status === 'off'
  if (!isOff && meals.length === 0) return null
  const today = toDateKey(new Date())
  const failure = swap.error ?? filling.error

  return (
    <section className="panel mt-6">
      <h2 className="font-bold">{isOff ? text.off : text.title}</h2>
      {isOff ? null : <p className="text-muted">{text.source}</p>}
      <ul className="py-2">
        {groupByDay(meals, ({ meal_date: date }) => date).map(({ date, items }) => (
          <li key={date} className="py-1">
            <span className="block text-muted text-sm">{formatDay(date, today)}</span>
            {MEAL_TYPES.flatMap((type) =>
              items.filter(({ meal_type }) => meal_type === type),
            ).map(({ id, meal_type: type, menu_description: menu }) => (
              <span
                key={id}
                className="flex min-h-13 items-center justify-between gap-3 py-1"
              >
                <span className="min-w-0 break-words font-bold">
                  {`${messages.mealTypes[typeOf(type)]}: ${menu}`}
                </span>
                <button
                  type="button"
                  aria-label={text.otherFor(menu, formatDay(date, today))}
                  disabled={swap.isPending}
                  onClick={() => swap.mutate(id)}
                  className="pill"
                >
                  {text.other}
                </button>
              </span>
            ))}
          </li>
        ))}
      </ul>
      <Button
        quiet
        className="bg-raised"
        busy={filling.isPending}
        onClick={() => filling.mutate(isOff)}
      >
        {isOff ? text.start : text.stop}
      </Button>
      <FormMessage
        problem={
          failure ? `${messages.errors.notSaved}. ${describeError(failure)}` : null
        }
      />
    </section>
  )
}
