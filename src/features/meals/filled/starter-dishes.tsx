import { useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { useStartWithDishes } from './use-filled-menu'

const text = messages.meals.filled

export function StarterDishes({ needed }: { needed: number }) {
  const [chosen, setChosen] = useState<string[]>([])
  const start = useStartWithDishes()

  function toggle(name: string) {
    setChosen(
      chosen.includes(name) ? chosen.filter((dish) => dish !== name) : [...chosen, name],
    )
  }

  return (
    <section className="panel mt-6">
      <h2 className="font-bold">{text.unknown}</h2>
      <p className="text-muted">{text.choose(needed)}</p>
      <ul className="flex flex-wrap gap-2 py-3">
        {text.dishes.map((name) => (
          <li key={name}>
            <button
              type="button"
              aria-pressed={chosen.includes(name)}
              onClick={() => toggle(name)}
              className="press min-h-12 rounded-full bg-raised px-4 font-medium aria-pressed:bg-action aria-pressed:font-bold aria-pressed:text-on-action"
            >
              {name}
            </button>
          </li>
        ))}
      </ul>
      <Button
        disabled={chosen.length < needed}
        busy={start.isPending}
        onClick={() => start.mutate(chosen)}
      >
        {text.useDishes}
      </Button>
      <FormMessage
        problem={
          start.isError
            ? `${messages.errors.notSaved}. ${describeError(start.error)}`
            : null
        }
      />
    </section>
  )
}
