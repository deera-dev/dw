import { addDays, toDateKey } from '@/shared/local-date'
import { queryKeys } from '@/shared/query-keys'
import { useUserId } from '@/shared/session/session-store'
import { useSave } from '@/shared/use-save'
import { saveMealPlan } from '../api'
import { useMealPlans, useRecipes } from '../use-meals'
import { deleteShoppingItems, insertShoppingItems } from './api'
import { type CheaperSwap, findCheaperSwaps, mealsStillAhead } from './cheaper-swaps'
import { DAYS_AHEAD, useItemPrices, useShopping } from './use-shopping'

export function useCheaperSwaps(): CheaperSwap[] {
  const now = new Date()
  const today = toDateKey(now)
  const { data: meals = [] } = useMealPlans(today, addDays(today, DAYS_AHEAD))
  const { data: recipes = [] } = useRecipes()
  const { all: items = [] } = useShopping()
  const prices = useItemPrices()
  return findCheaperSwaps({
    meals: mealsStillAhead(meals, today, now.getHours()),
    recipes,
    items,
    prices,
  })
}

export function useSwapMenu() {
  const userId = useUserId()
  return useSave(
    async ({ meal, recipe, removed, added }: CheaperSwap) => {
      await saveMealPlan({
        meal_date: meal.meal_date,
        meal_type: meal.meal_type,
        menu_description: recipe.name,
        recipe_id: recipe.id,
        created_by: userId,
      })
      await deleteShoppingItems(removed.map(({ id }) => id))
      if (added.length > 0) await insertShoppingItems(added)
    },
    [queryKeys.mealPlans, queryKeys.todayMeals, queryKeys.shoppingItems],
  )
}
