import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { MONEY_KEYS } from '../money-keys'
import { fetchOpenEntries, reviewAsTransfer, reviewEntry } from './api'

export function useOpenEntries() {
  return useQuery({ queryKey: queryKeys.openMoneyEntries, queryFn: fetchOpenEntries })
}

export const useReviewEntry = () => useSave(reviewEntry, MONEY_KEYS)

export const useReviewAsTransfer = () => useSave(reviewAsTransfer, MONEY_KEYS)
