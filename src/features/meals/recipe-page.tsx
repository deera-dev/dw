import { useNavigate, useParams } from '@tanstack/react-router'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { Button } from '@/shared/ui/button'
import { LoadError } from '@/shared/ui/load-error'
import { SectionTitle } from '@/shared/ui/section-title'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { RecipeForm } from './recipe-form'
import { useRecipes, useUpdateRecipe } from './use-meals'

const EDIT = 'recipe-edit'

function RecipeText({ title, text }: { title: string; text: string | null }) {
  if (!text) return null
  return (
    <section>
      <SectionTitle title={title} />
      <p className="whitespace-pre-line break-words">{text}</p>
    </section>
  )
}

export function RecipePage() {
  const navigate = useNavigate()
  const { recipeId } = useParams({ from: '/meals/recipes/$recipeId' })
  const { overlay, open, close } = useOverlay()
  const { data: recipes, isError } = useRecipes()
  const updateRecipe = useUpdateRecipe()
  const recipe = recipes?.find(({ id }) => id === recipeId)
  const title = recipe?.name ?? (recipes ? messages.meals.recipeNotFound : '')

  return (
    <>
      <BackTitle title={title} to="/meals/recipes" />
      <div className="px-gutter pb-8">
        {isError ? <LoadError /> : null}
        {recipe ? (
          <>
            <RecipeText title={messages.meals.ingredients} text={recipe.ingredients} />
            <RecipeText title={messages.meals.instructions} text={recipe.instructions} />
            <div className="flex gap-2 pt-8">
              <Button
                quiet
                className="bg-raised"
                busy={updateRecipe.isPending}
                onClick={() =>
                  updateRecipe.mutate({
                    id: recipe.id,
                    patch: { is_favorite: !recipe.is_favorite },
                  })
                }
              >
                {recipe.is_favorite
                  ? messages.meals.unfavorite
                  : messages.meals.makeFavorite}
              </Button>
              <Button onClick={() => open(EDIT)}>{messages.actions.edit}</Button>
            </div>
            {updateRecipe.isError ? (
              <p role="alert" className="pt-3 text-danger">
                {messages.errors.notSaved}. {describeError(updateRecipe.error)}
              </p>
            ) : null}
            <Sheet
              title={messages.meals.editRecipe}
              open={overlay === EDIT}
              onClose={close}
            >
              <RecipeForm
                recipe={recipe}
                onClose={close}
                onRemoved={() => navigate({ to: '/meals/recipes', replace: true })}
              />
            </Sheet>
          </>
        ) : null}
      </div>
    </>
  )
}
