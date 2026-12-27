import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import type { Wish } from './advice'
import {
  answerPurchase,
  askAgreement,
  buy,
  dropPurchase,
  fetchAdvice,
  fetchAssistantSettings,
  fetchOpenPurchases,
  fetchTodo,
  saveAssistantSettings,
  undoPurchase,
  waitFor,
} from './api'

const PURCHASES = [queryKeys.purchases, queryKeys.moneyTodo]
const WITH_REMINDERS = [
  ...PURCHASES,
  queryKeys.reminders,
  queryKeys.occurrences,
  queryKeys.todayReminders,
]
const WITH_MONEY = [
  ...WITH_REMINDERS,
  queryKeys.purchaseAdvice,
  queryKeys.moneyPlan,
  queryKeys.transactions,
  queryKeys.allTransactions,
  queryKeys.monthlySummary,
  queryKeys.balance,
  queryKeys.currentMonthExpense,
  queryKeys.openMoneyEntries,
]

export function useAdvice(wish: Wish | null) {
  return useQuery({
    queryKey: [...queryKeys.purchaseAdvice, wish?.price, wish?.category],
    queryFn: () => (wish ? fetchAdvice(wish) : null),
    enabled: wish !== null,
  })
}

export function useMoneyTodo() {
  return useQuery({ queryKey: queryKeys.moneyTodo, queryFn: fetchTodo })
}

export function useOpenPurchases() {
  return useQuery({ queryKey: queryKeys.purchases, queryFn: fetchOpenPurchases })
}

export function useAssistantSettings() {
  return useQuery({
    queryKey: queryKeys.assistantSettings,
    queryFn: fetchAssistantSettings,
  })
}

export const useWaitFor = () => useSave(waitFor, WITH_REMINDERS)
export const useAskAgreement = () => useSave(askAgreement, PURCHASES)
export const useAnswerPurchase = () => useSave(answerPurchase, PURCHASES)
export const useDropPurchase = () => useSave(dropPurchase, WITH_REMINDERS)
export const useBuy = () => useSave(buy, WITH_MONEY)
export const useUndoPurchase = () => useSave(undoPurchase, WITH_MONEY)
export const useSaveAssistantSettings = () =>
  useSave(saveAssistantSettings, [queryKeys.assistantSettings, queryKeys.purchaseAdvice])
