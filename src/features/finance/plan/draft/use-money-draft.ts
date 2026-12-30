import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { computeTotalWealth, listUnknownBalances } from '../../account-balance'
import { useAccounts, useAllTransactions, useTransfers } from '../../use-finance'
import {
  acceptMoneyDraft,
  fetchPlanAutomation,
  setPlanFilling,
  undoMoneyPlan,
} from './api'

const SET_ASIDE = ['tabungan', 'saham']
const PLAN_KEYS = [
  queryKeys.moneyPlan,
  queryKeys.planAutomation,
  queryKeys.moneyTodo,
  queryKeys.purchaseAdvice,
]

export function useMoneyNow(): number | null {
  const { data: accounts = [] } = useAccounts()
  const { data: transactions } = useAllTransactions()
  const { data: transfers } = useTransfers()
  const spendable = accounts.filter(({ type }) => !SET_ASIDE.includes(type))
  if (!transactions || !transfers || spendable.length === 0) return null
  if (listUnknownBalances(spendable).length > 0) return null
  return computeTotalWealth(spendable, transactions, transfers)
}

export function usePlanAutomation() {
  return useQuery({ queryKey: queryKeys.planAutomation, queryFn: fetchPlanAutomation })
}

export const useAcceptDraft = () => useSave(acceptMoneyDraft, PLAN_KEYS)
export const useUndoMoneyPlan = () => useSave(undoMoneyPlan, PLAN_KEYS)
export const usePlanFilling = () => useSave(setPlanFilling, PLAN_KEYS)
