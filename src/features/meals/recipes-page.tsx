import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { PageAction } from '@/shared/ui/page-action'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { RecipeForm } from './recipe-form'
import { useRecipes } from './use-meals'

const NEW_RECIPE = 'recipe-new'
const SEARCH_FROM = 8

export function RecipesPage() {
  const navigate = useNavigate()
  const { overlay, open, close } = useOverlay()
  const { data: recipes, isError } = useRecipes()
  const [search, setSearch] = useState('')
  const words = search.trim().toLowerCase()
  const found = recipes?.filter(({ name, ingredients }) =>
    `${name} ${ingredients ?? ''}`.toLowerCase().includes(words),
  )

  return (
    <>
      <div className="flex flex-col gap-4 px-gutter pt-4">
        {recipes && recipes.length >= SEARCH_FROM ? (
          <Field
            type="search"
            label={messages.meals.searchRecipes}
            value={search}
            onChange={({ target }) => setSearch(target.value)}
          />
        ) : null}
        {isError ? <LoadError /> : null}
        {found?.length === 0 ? (
          <p className="text-muted">
            {words ? messages.meals.recipeNotFound : messages.meals.noRecipes}
          </p>
        ) : null}
      </div>
      <ul className="divide-y divide-line">
        {found?.map((recipe) => (
          <ListRow
            key={recipe.id}
            title={recipe.name}
            detail={recipe.ingredients}
            value={
              recipe.is_favorite ? (
                <span className="font-medium text-muted text-sm">
                  {messages.meals.favorite}
                </span>
              ) : null
            }
            onOpen={() =>
              navigate({
                to: '/meals/recipes/$recipeId',
                params: { recipeId: recipe.id },
              })
            }
          />
        ))}
      </ul>
      <PageAction>
        <Button onClick={() => open(NEW_RECIPE)}>{messages.actions.addRecipe}</Button>
      </PageAction>
      <Sheet
        title={messages.meals.newRecipe}
        open={overlay === NEW_RECIPE}
        onClose={close}
      >
        <RecipeForm onClose={close} />
      </Sheet>
    </>
  )
}
