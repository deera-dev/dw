import { queryKeys } from '@/shared/query-keys'
import { useUserId } from '@/shared/session/session-store'
import { useSave } from '@/shared/use-save'
import { saveMealPlans } from '../api'
import { deleteShoppingItems } from './api'
import { type CheaperSwap, findCheaperSwaps } from './cheaper-swaps'
import { mealsStillAhead } from './list'
import { useItemPrices, useMealsAhead, useShopping } from './use-shopping'

export function useCheaperSwaps(): CheaperSwap[] {
  const { meals, recipes, now } = useMealsAhead()
  const { items = [], justBought = [] } = useShopping()
  const prices = useItemPrices()
  return findCheaperSwaps({
    meals: mealsStillAhead(meals, now),
    recipes,
    items: [...items, ...justBought],
    prices,
  })
}

export function useSwapMenu() {
  const userId = useUserId()
  const { items = [] } = useShopping()
  return useSave(
    async ({ meal, recipe, removed }: CheaperSwap) => {
      await saveMealPlans([
        {
          meal_date: meal.meal_date,
          meal_type: meal.meal_type,
          menu_description: recipe.name,
          recipe_id: recipe.id,
          created_by: userId,
        },
      ])
      const written = items.filter(({ isFromMenu }) => !isFromMenu).map(({ id }) => id)
      const gone = removed.map(({ id }) => id).filter((id) => written.includes(id))
      if (gone.length > 0) await deleteShoppingItems(gone)
    },
    [queryKeys.mealPlans, queryKeys.todayMeals, queryKeys.shoppingItems],
  )
}
