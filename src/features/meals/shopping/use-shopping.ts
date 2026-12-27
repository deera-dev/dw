import { useQuery } from '@tanstack/react-query'
import type { TablesUpdate } from '@/lib/database.types'
import type { ChecklistActions } from '@/shared/checklist/checklist'
import { addDays, toDateKey } from '@/shared/local-date'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { useMealPlans, useRecipes } from '../use-meals'
import {
  clearShoppingItems,
  deleteShoppingItem,
  fetchShoppingItems,
  insertShoppingItems,
  updateShoppingItem,
} from './api'
import { missingIngredients } from './ingredients'
import { fetchItemPrices } from './prices-api'

const KEYS = [queryKeys.shoppingItems]
export const DAYS_AHEAD = 2

export function useShopping() {
  const { data, isError } = useQuery({
    queryKey: queryKeys.shoppingItems,
    queryFn: fetchShoppingItems,
  })
  return { all: data, items: data?.filter((item) => !item.cleared_at), isError }
}

export function useMenuIngredients(): string[] {
  const today = toDateKey(new Date())
  const { data: meals = [] } = useMealPlans(today, addDays(today, DAYS_AHEAD))
  const { data: recipes = [] } = useRecipes()
  const { all } = useShopping()
  return all ? missingIngredients(meals, recipes, all) : []
}

export const useAddShopping = () => useSave(insertShoppingItems, KEYS)
export function useItemPrices() {
  const { data } = useQuery({
    queryKey: queryKeys.itemPrices,
    queryFn: fetchItemPrices,
  })
  return data ?? []
}

export const useRestoreShopping = () =>
  useSave(
    (id: string) => updateShoppingItem(id, { is_done: false, cleared_at: null }),
    KEYS,
  )
export const useClearShopping = () => useSave(clearShoppingItems, KEYS)

export function useShoppingActions(): ChecklistActions {
  const add = useAddShopping()
  const update = useSave(
    ({ id, patch }: { id: string; patch: TablesUpdate<'shopping_items'> }) =>
      updateShoppingItem(id, patch),
    KEYS,
  )
  const remove = useSave(deleteShoppingItem, KEYS)
  return {
    add: add.mutateAsync,
    update: (id, patch) => update.mutateAsync({ id, patch }),
    remove: remove.mutateAsync,
  }
}
