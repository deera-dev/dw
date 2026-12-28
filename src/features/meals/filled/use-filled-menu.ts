import { useQuery } from '@tanstack/react-query'
import { addDays, toDateKey } from '@/shared/local-date'
import { queryKeys } from '@/shared/query-keys'
import { useUserId } from '@/shared/session/session-store'
import { useSave } from '@/shared/use-save'
import { useMealPlans } from '../use-meals'
import { fetchMenuAutomation, setMenuFilling, startWithDishes, swapMeal } from './api'

const DAYS_AHEAD = 7
const MENU_KEYS = [queryKeys.mealPlans, queryKeys.todayMeals]

export function useMenuAutomation() {
  return useQuery({ queryKey: queryKeys.menuAutomation, queryFn: fetchMenuAutomation })
}

export function useFilledMeals() {
  const today = toDateKey(new Date())
  const { data: plans = [] } = useMealPlans(today, addDays(today, DAYS_AHEAD))
  return plans
    .filter(({ filled_by_dw_at: filledAt }) => filledAt)
    .toSorted((a, b) => a.meal_date.localeCompare(b.meal_date))
}

export const useSwapMeal = () => useSave(swapMeal, MENU_KEYS)

export const useMenuFilling = () =>
  useSave(setMenuFilling, [...MENU_KEYS, queryKeys.menuAutomation])

export function useStartWithDishes() {
  const userId = useUserId()
  return useSave(
    (names: string[]) => startWithDishes(names, userId),
    [...MENU_KEYS, queryKeys.menuAutomation, queryKeys.recipes],
  )
}
