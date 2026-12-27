import { useQuery } from '@tanstack/react-query'
import type { TablesUpdate } from '@/lib/database.types'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import {
  deleteMealPlan,
  deleteRecipe,
  fetchMealPlans,
  fetchRecipes,
  fetchTodayMeals,
  insertRecipe,
  saveMealPlans,
  updateRecipe,
} from './api'

const PLAN_KEYS = [queryKeys.mealPlans, queryKeys.todayMeals]
const RECIPE_KEYS = [queryKeys.recipes]

export function useMealPlans(from: string, to: string) {
  return useQuery({
    queryKey: [...queryKeys.mealPlans, from, to],
    queryFn: () => fetchMealPlans(from, to),
  })
}

export function useTodayMeals() {
  return useQuery({ queryKey: queryKeys.todayMeals, queryFn: fetchTodayMeals })
}

export function useSaveMealPlans() {
  return useSave(saveMealPlans, PLAN_KEYS)
}

export function useDeleteMealPlan() {
  return useSave(deleteMealPlan, PLAN_KEYS)
}

export function useRecipes() {
  return useQuery({ queryKey: queryKeys.recipes, queryFn: fetchRecipes })
}

export function useAddRecipe() {
  return useSave(insertRecipe, RECIPE_KEYS)
}

export function useUpdateRecipe() {
  return useSave(
    ({ id, patch }: { id: string; patch: TablesUpdate<'recipes'> }) =>
      updateRecipe(id, patch),
    RECIPE_KEYS,
  )
}

export function useDeleteRecipe() {
  return useSave(deleteRecipe, [...RECIPE_KEYS, ...PLAN_KEYS])
}
