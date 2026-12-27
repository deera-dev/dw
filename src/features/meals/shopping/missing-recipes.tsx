import { useState } from 'react'
import { messages } from '@/shared/messages'
import { FormMessage } from '@/shared/ui/form-message'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { RecipeForm } from '../recipe-form'
import { useRecipeHelp } from '../recipe-help'
import { menusWithoutIngredients } from './list'
import { useMealsAhead } from './use-shopping'

const FILLED = 'recipe-filled'
const text = messages.meals.help

export function MissingRecipes() {
  const { meals, recipes, now, isReady } = useMealsAhead()
  const { overlay, open, close } = useOverlay()
  const askHelp = useRecipeHelp()
  const [asked, setAsked] = useState<string | null>(null)
  const missing = isReady ? menusWithoutIngredients(meals, recipes, now) : []
  const isOpen = overlay === FILLED && Boolean(askHelp.data)
  if (missing.length === 0 && !isOpen) return null

  function fillIn(menu: string) {
    setAsked(menu)
    askHelp.mutate(menu, { onSuccess: () => open(FILLED) })
  }

  return (
    <section className="panel mt-4">
      <h2 className="font-bold">{text.missing}</h2>
      <ul>
        {missing.map(({ menu }) => (
          <li key={menu} className="flex min-h-15 items-center justify-between gap-3">
            <span className="min-w-0 break-words">{menu}</span>
            <button
              type="button"
              aria-label={text.fillFor(menu)}
              aria-busy={askHelp.isPending && asked === menu}
              disabled={askHelp.isPending}
              onClick={() => fillIn(menu)}
              className="pill"
            >
              {askHelp.isPending && asked === menu ? text.filling : text.fill}
            </button>
          </li>
        ))}
      </ul>
      <FormMessage problem={askHelp.error?.message ?? null} />
      <Sheet title={messages.meals.newRecipe} open={isOpen} onClose={close}>
        <RecipeForm
          key={askHelp.data?.name}
          recipe={missing.find(({ menu }) => menu === asked)?.recipe}
          help={askHelp.data}
          onClose={close}
        />
      </Sheet>
    </section>
  )
}
