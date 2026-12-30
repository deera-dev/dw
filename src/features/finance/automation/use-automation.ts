import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { MONEY_KEYS } from '../money-keys'
import {
  chooseMailAccount,
  fetchCategoryRules,
  fetchKnownParties,
  fetchMailOrigins,
  fetchShopCategories,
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

export function useShopCategories() {
  return useQuery({ queryKey: queryKeys.shopCategories, queryFn: fetchShopCategories })
}

export const useChooseMailAccount = () =>
  useSave(chooseMailAccount, [
    queryKeys.mailOrigins,
    queryKeys.allTransactions,
    queryKeys.accountTransfers,
    queryKeys.openMoneyEntries,
  ])

export const useForgetRule = () => useSave(forgetRule, MONEY_KEYS)
