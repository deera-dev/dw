import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { FormMessage } from '@/shared/ui/form-message'
import { useAddShopping, useMenuIngredients } from './use-shopping'

const text = messages.meals.shopping

export function MenuIngredients() {
  const ingredients = useMenuIngredients()
  const add = useAddShopping()
  if (ingredients.length === 0) return null
  return (
    <section className="panel mt-4">
      <h2 className="font-bold">{text.fromMenu}</h2>
      <p className="break-words pt-1 text-muted">{ingredients.join(', ')}</p>
      <button
        type="button"
        disabled={add.isPending}
        onClick={() => add.mutate(ingredients)}
        className="pill mt-3 w-full"
      >
        {text.addFromMenu(ingredients.length)}
      </button>
      <FormMessage
        problem={
          add.isError ? `${messages.errors.notSaved}. ${describeError(add.error)}` : null
        }
      />
    </section>
  )
}
