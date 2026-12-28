import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import {
  chooseMailAccount,
  fetchCategoryRules,
  fetchKnownParties,
  fetchMailOrigins,
  fetchTransferRules,
  forgetRule,
} from './api'

export function useMailOrigins() {
  return useQuery({ queryKey: queryKeys.mailOrigins, queryFn: fetchMailOrigins })
}

export function useTransferRules() {
  return useQuery({ queryKey: queryKeys.transferRules, queryFn: fetchTransferRules })
}

export function useCategoryRules() {
  return useQuery({ queryKey: queryKeys.categoryRules, queryFn: fetchCategoryRules })
}

export function useKnownParties() {
  return useQuery({ queryKey: queryKeys.knownParties, queryFn: fetchKnownParties })
}

export const useChooseMailAccount = () =>
  useSave(chooseMailAccount, [
    queryKeys.mailOrigins,
    queryKeys.allTransactions,
    queryKeys.accountTransfers,
    queryKeys.openMoneyEntries,
  ])

export const useForgetRule = () =>
  useSave(forgetRule, [
    queryKeys.transferRules,
    queryKeys.categoryRules,
    queryKeys.knownParties,
  ])
