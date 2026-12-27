import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { fetchOpenEntries, reviewEntry } from './api'

const CHANGED = [
  queryKeys.openMoneyEntries,
  queryKeys.transactions,
  queryKeys.allTransactions,
  queryKeys.accountTransfers,
  queryKeys.monthlySummary,
  queryKeys.balance,
  queryKeys.currentMonthExpense,
  queryKeys.moneyPlan,
]

export function useOpenEntries() {
  return useQuery({ queryKey: queryKeys.openMoneyEntries, queryFn: fetchOpenEntries })
}

export const useReviewEntry = () => useSave(reviewEntry, CHANGED)
