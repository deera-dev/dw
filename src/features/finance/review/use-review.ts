import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { fetchOpenEntries, reviewAsTransfer, reviewEntry } from './api'

const CHANGED = [
  queryKeys.openMoneyEntries,
  queryKeys.automaticEntries,
  queryKeys.transactions,
  queryKeys.allTransactions,
  queryKeys.accountTransfers,
  queryKeys.monthlySummary,
  queryKeys.balance,
  queryKeys.currentMonthExpense,
  queryKeys.moneyPlan,
  queryKeys.mailOrigins,
  queryKeys.transferRules,
  queryKeys.categoryRules,
]

export function useOpenEntries() {
  return useQuery({ queryKey: queryKeys.openMoneyEntries, queryFn: fetchOpenEntries })
}

export const useReviewEntry = () => useSave(reviewEntry, CHANGED)

export const useReviewAsTransfer = () => useSave(reviewAsTransfer, CHANGED)
