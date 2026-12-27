import { useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { formatDay } from '@/shared/format'
import { groupByDay } from '@/shared/group-by-day'
import { addDays, toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { useMealPlans, useRecipes, useSaveMealPlans } from './use-meals'
import { type DraftMeal, draftWeek, replaceDay } from './week-draft'

const DAYS_BACK = 56
const DAYS_AHEAD = 7
const text = messages.meals.draft

const describeMeal = ({ type, name }: DraftMeal) => `${messages.mealTypes[type]}: ${name}`

export function WeekDraftPanel() {
  const userId = useUserId()
  const today = toDateKey(new Date())
  const { data: plans } = useMealPlans(
    addDays(today, -DAYS_BACK),
    addDays(today, DAYS_AHEAD),
  )
  const { data: recipes } = useRecipes()
  const savePlans = useSaveMealPlans()
  const [changed, setChanged] = useState<DraftMeal[] | null>(null)
  if (!plans || !recipes) return null
  const history = { plans, recipes, today }
  const isEmpty = ({ date, type }: DraftMeal) =>
    !plans.some((plan) => plan.meal_date === date && plan.meal_type === type)
  const draft = (changed ?? draftWeek(history)).filter(isEmpty)
  if (draft.length === 0) return null

  function accept() {
    savePlans.mutate(
      draft.map(({ date, type, name, recipeId }) => ({
        meal_date: date,
        meal_type: type,
        menu_description: name,
        recipe_id: recipeId,
        created_by: userId,
      })),
    )
  }

  return (
    <section className="panel mt-6">
      <h2 className="font-bold">{text.title}</h2>
      <p className="text-muted">{text.source}</p>
      <ul className="py-2">
        {groupByDay(draft, ({ date }) => date).map(({ date, items: meals }) => (
          <li
            key={date}
            className="flex min-h-15 items-center justify-between gap-3 py-2"
          >
            <span className="min-w-0 break-words">
              <span className="block text-muted text-sm">{formatDay(date, today)}</span>
              {meals.map((meal) => (
                <span key={meal.type} className="block font-bold">
                  {describeMeal(meal)}
                </span>
              ))}
            </span>
            <button
              type="button"
              aria-label={text.otherOn(formatDay(date, today))}
              onClick={() => setChanged(replaceDay(draft, date, history))}
              className="pill"
            >
              {text.other}
            </button>
          </li>
        ))}
      </ul>
      <Button busy={savePlans.isPending} onClick={accept}>
        {text.use}
      </Button>
      <FormMessage
        problem={
          savePlans.isError
            ? `${messages.errors.notSaved}. ${describeError(savePlans.error)}`
            : null
        }
      />
    </section>
  )
}
