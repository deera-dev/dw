import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { answerStaple, fetchStaples, trackStaple } from './api'

export function useStaples() {
  return useQuery({ queryKey: queryKeys.staples, queryFn: fetchStaples })
}

export const useAnswerStaple = () =>
  useSave(answerStaple, [queryKeys.staples, queryKeys.shoppingItems])

export const useTrackStaple = () => useSave(trackStaple, [queryKeys.staples])
