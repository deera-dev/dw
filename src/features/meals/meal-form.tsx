import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { addDays } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Button } from '@/shared/ui/button'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import type { MealType } from './meal-types'
import { recommendRecipeForMeal } from './recommendation'
import {
  useDeleteMealPlan,
  useMealPlans,
  useRecipes,
  useSaveMealPlans,
} from './use-meals'

const DAYS_REMEMBERED = 7
const SHOWN_RECIPES = 12

type MealFormProps = {
  date: string
  type: MealType
  plan: Tables<'meal_plans'> | undefined
  onClose: () => void
}

export function MealForm({ date, type, plan, onClose }: MealFormProps) {
  const userId = useUserId()
  const { data: recipes = [] } = useRecipes()
  const { data: recentPlans = [] } = useMealPlans(
    addDays(date, -DAYS_REMEMBERED),
    addDays(date, -1),
  )
  const savePlans = useSaveMealPlans()
  const deletePlan = useDeleteMealPlan()
  const [menu, setMenu] = useState(plan?.menu_description ?? '')
  const [recipeId, setRecipeId] = useState(plan?.recipe_id ?? null)
  const matching = recipes.filter(
    ({ name }) => recipeId || name.toLowerCase().includes(menu.trim().toLowerCase()),
  )

  function choose(id: string) {
    const recipe = recipes.find((candidate) => candidate.id === id)
    if (!recipe) return
    setMenu(recipe.name)
    setRecipeId(recipe.id)
  }

  function save() {
    if (!menu.trim()) return messages.meals.menuMissing
    return savePlans.mutateAsync([
      {
        meal_date: date,
        meal_type: type,
        menu_description: menu.trim(),
        recipe_id: recipeId,
        is_ordered: false,
        created_by: userId,
      },
    ])
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        plan && {
          question: `${messages.meals.deletePlan} ${plan.menu_description}`,
          remove: () => deletePlan.mutateAsync(plan.id),
        }
      }
    >
      <Field
        label={messages.meals.menu}
        autoComplete="off"
        value={menu}
        onChange={({ target }) => {
          setMenu(target.value)
          setRecipeId(null)
        }}
      />
      {matching.length > 0 ? (
        <Choices
          label={messages.meals.fromRecipes}
          options={matching
            .slice(0, SHOWN_RECIPES)
            .map(({ id, name }) => ({ value: id, label: name }))}
          value={recipeId}
          onChange={choose}
        />
      ) : null}
      {recipes.length > 1 ? (
        <Button
          quiet
          className="bg-raised"
          onClick={() => {
            const others = recipes.filter(({ id }) => id !== recipeId)
            choose(recommendRecipeForMeal(others, recentPlans)?.id ?? '')
          }}
        >
          {messages.meals.suggest}
        </Button>
      ) : null}
    </EntryForm>
  )
}
