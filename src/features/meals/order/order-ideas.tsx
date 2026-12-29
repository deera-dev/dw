import { describeError } from '@/shared/describe-error'
import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { FormMessage } from '@/shared/ui/form-message'
import { useNow } from '@/shared/use-now'
import type { OrderIdea } from './api'
import { GRAB_FOOD } from './grab-address'
import { useOrderIdeas, useSaveOrder, useSkipOrderIdea } from './use-order-ideas'

const text = messages.meals.order

const NEAR_MEALS = [
  { from: 10, to: 14 },
  { from: 16, to: 21 },
]

function describe({ dishes, price, lastOn, kind }: OrderIdea, today: string): string {
  if (kind === 'dish') return text.known
  return [
    ...dishes,
    ...(price === null ? [] : [text.about(formatNumber(price))]),
    ...(lastOn ? [text.last(formatDay(lastOn, today))] : []),
  ].join(', ')
}

export function OrderIdeas({ onlyNearMeals = false }: { onlyNearMeals?: boolean }) {
  const userId = useUserId()
  const hour = useNow().getHours()
  const { data } = useOrderIdeas()
  const save = useSaveOrder()
  const skip = useSkipOrderIdea()
  const isNearMeal = NEAR_MEALS.some(({ from, to }) => hour >= from && hour < to)
  if (!data || data.isChosen || data.ideas.length === 0) return null
  if (onlyNearMeals && !isNearMeal) return null
  const { date, meal, room, ideas } = data
  const failure = save.error ?? skip.error

  function pick(name: string) {
    navigator.clipboard?.writeText(name).catch(() => undefined)
    save.mutate([
      {
        meal_date: date,
        meal_type: meal,
        menu_description: name,
        recipe_id: null,
        is_ordered: true,
        created_by: userId,
      },
    ])
  }

  return (
    <section className="panel mt-4">
      <h2 className="font-bold">{text.title[meal]}</h2>
      {room === null ? null : (
        <p className="text-muted">{text.room(formatRupiah(room))}</p>
      )}
      <ul className="py-1">
        {ideas.map((idea) => (
          <li
            key={idea.name}
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2"
          >
            <span className="min-w-0 break-words">
              <span className="block font-bold">{idea.name}</span>
              <span className="block text-muted text-sm">{describe(idea, date)}</span>
            </span>
            <span className="flex gap-2">
              <button
                type="button"
                aria-label={text.skipOf(idea.name)}
                disabled={skip.isPending}
                onClick={() => skip.mutate(idea.name)}
                className="press min-h-11 rounded-full px-3 font-medium text-muted"
              >
                {text.skip}
              </button>
              <a
                href={GRAB_FOOD}
                target="_blank"
                rel="noreferrer"
                aria-label={text.pickOf(idea.name)}
                onClick={() => pick(idea.name)}
                className="pill"
              >
                {text.pick}
              </a>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-muted text-sm">{text.copied}</p>
      <FormMessage
        problem={
          failure ? `${messages.errors.notSaved}. ${describeError(failure)}` : null
        }
      />
    </section>
  )
}
