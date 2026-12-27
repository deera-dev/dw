import { describeError } from '@/shared/describe-error'
import { formatDay, formatRupiah } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { FormMessage } from '@/shared/ui/form-message'
import type { CheaperSwap } from './cheaper-swaps'
import { useCheaperSwaps, useSwapMenu } from './use-cheaper-menu'

const text = messages.meals.shopping

const mealNames: Record<string, string> = messages.mealTypes

function describeMeal({ meal_date, meal_type }: CheaperSwap['meal']) {
  const day = formatDay(meal_date, toDateKey(new Date()))
  return `${day}, ${(mealNames[meal_type] ?? meal_type).toLowerCase()}`
}

export function CheaperMenu() {
  const swaps = useCheaperSwaps()
  const swapMenu = useSwapMenu()
  if (swaps.length === 0) return null
  return (
    <section className="panel mt-4">
      <h2 className="font-bold">{text.cheaperTitle}</h2>
      <ul>
        {swaps.map((swap) => (
          <li key={swap.meal.id} className="break-words pt-3">
            <p className="text-muted">{describeMeal(swap.meal)}</p>
            <p className="font-bold">
              {text.cheaper(swap.meal.menu_description, swap.recipe.name)}
            </p>
            <p>
              {text.cheaperSaving(formatRupiah(swap.saving), swap.unpriced.join(', '))}
            </p>
            <p className="pt-1 text-muted">
              {text.cheaperRemoved(swap.removed.map(({ title }) => title).join(', '))}{' '}
              {swap.added.length > 0 ? text.cheaperAdded(swap.added.join(', ')) : null}
            </p>
            <button
              type="button"
              aria-label={text.cheaperSwapTo(swap.recipe.name)}
              disabled={swapMenu.isPending}
              onClick={() => swapMenu.mutate(swap)}
              className="pill mt-3 w-full"
            >
              {text.cheaperSwap}
            </button>
          </li>
        ))}
      </ul>
      <FormMessage
        problem={
          swapMenu.isError
            ? `${messages.errors.notSaved}. ${describeError(swapMenu.error)}`
            : null
        }
      />
    </section>
  )
}
