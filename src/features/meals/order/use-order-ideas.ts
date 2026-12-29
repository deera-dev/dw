import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { saveMealPlans } from '../api'
import { fetchOrderIdeas, skipOrderIdea } from './api'

export function useOrderIdeas() {
  return useQuery({ queryKey: queryKeys.orderIdeas, queryFn: fetchOrderIdeas })
}

export const useSkipOrderIdea = () => useSave(skipOrderIdea, [queryKeys.orderIdeas])

export const useSaveOrder = () =>
  useSave(saveMealPlans, [
    queryKeys.mealPlans,
    queryKeys.todayMeals,
    queryKeys.orderIdeas,
  ])
