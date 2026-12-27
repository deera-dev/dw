import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { PageAction } from '@/shared/ui/page-action'
import { Sheet } from '@/shared/ui/sheet'
import { useListSearch } from '@/shared/ui/use-list-search'
import { useOverlay } from '@/shared/use-overlay'
import { RecipeForm } from './recipe-form'
import { useRecipes } from './use-meals'

const NEW_RECIPE = 'recipe-new'

export function RecipesPage() {
  const navigate = useNavigate()
  const { overlay, open, close } = useOverlay()
  const { data: recipes, isError } = useRecipes()
  const { field, found, isSearching } = useListSearch(
    recipes,
    messages.meals.searchRecipes,
    ({ name, ingredients }) => `${name} ${ingredients ?? ''}`,
  )

  return (
    <>
      <div className="flex flex-col gap-4 px-gutter pt-4">
        {field}
        {isError ? <LoadError /> : null}
        {found?.length === 0 ? (
          <p className="text-muted">
            {isSearching ? messages.meals.recipeNotFound : messages.meals.noRecipes}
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
