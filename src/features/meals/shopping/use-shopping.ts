import { useQuery } from '@tanstack/react-query'
import { addDays, toDateKey } from '@/shared/local-date'
import { queryKeys } from '@/shared/query-keys'
import { useNow } from '@/shared/use-now'
import { useSave } from '@/shared/use-save'
import { useMealPlans, useRecipes } from '../use-meals'
import { clearShoppingItems, fetchShoppingItems, updateShoppingItem } from './api'
import { composeList } from './list'
import { DAYS_AHEAD } from './load-list'
import { fetchItemPrices } from './prices-api'

const KEYS = [queryKeys.shoppingItems, queryKeys.staples]
const DAYS_SHOWN = 3

export function useItemPrices() {
  const { data } = useQuery({
    queryKey: queryKeys.itemPrices,
    queryFn: fetchItemPrices,
  })
  return data ?? []
}

export function useMealsAhead() {
  const now = useNow()
  const today = toDateKey(now)
  const { data: meals } = useMealPlans(today, addDays(today, DAYS_AHEAD))
  const { data: recipes } = useRecipes()
  const isReady = Boolean(meals && recipes)
  return { meals: meals ?? [], recipes: recipes ?? [], now, isReady }
}

export function useShopping() {
  const { data: rows, isError } = useQuery({
    queryKey: queryKeys.shoppingItems,
    queryFn: fetchShoppingItems,
  })
  const kitchen = useMealsAhead()
  const prices = useItemPrices()
  const shownSince = addDays(toDateKey(kitchen.now), -DAYS_SHOWN)
  return {
    items: rows && composeList({ rows, prices, ...kitchen }),
    justBought: rows?.filter(
      ({ cleared_at: at }) => at && toDateKey(new Date(at)) >= shownSince,
    ),
    isError,
  }
}

export const useRestoreShopping = () =>
  useSave(
    (id: string) => updateShoppingItem(id, { is_done: false, cleared_at: null }),
    KEYS,
  )
export const useClearShopping = () => useSave(clearShoppingItems, KEYS)
