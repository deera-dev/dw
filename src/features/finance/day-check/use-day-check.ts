import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { fetchDayCheck, saveDayCheck } from './api'

export function useDayCheck(day: string) {
  return useQuery({
    queryKey: [...queryKeys.moneyDayChecks, day],
    queryFn: () => fetchDayCheck(day),
  })
}

export function useSaveDayCheck() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: saveDayCheck,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.moneyDayChecks }),
  })
}
