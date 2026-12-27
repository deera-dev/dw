import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { fetchRecentWeights, fetchTodayWater, insertWaterGlass } from './api'

export function useTodayWater() {
  return useQuery({ queryKey: queryKeys.waterToday, queryFn: fetchTodayWater })
}

export function useAddWaterGlass(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => insertWaterGlass(userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.waterToday }),
  })
}

export function useRecentWeights() {
  return useQuery({ queryKey: queryKeys.weightRecentAll, queryFn: fetchRecentWeights })
}
