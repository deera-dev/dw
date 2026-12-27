import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { TablesInsert, TablesUpdate } from '@/lib/database.types'
import { queryKeys } from '@/shared/query-keys'
import {
  computeCurrentMonthCashFlow,
  computeTotalWealth,
  listUnknownBalances,
} from './account-balance'
import {
  fetchAccounts,
  fetchAllTransactions,
  fetchCurrentBalance,
  fetchCurrentMonthExpense,
  fetchMonthlySummary,
  fetchTransfers,
  insertAccount,
  insertTransaction,
  removeAccount,
  removeTransaction,
  setAccountBalance,
  updateAccount,
  updateTransaction,
} from './api'

export function useAllTransactions() {
  return useQuery({ queryKey: queryKeys.allTransactions, queryFn: fetchAllTransactions })
}

export function useMonthlySummary() {
  return useQuery({ queryKey: queryKeys.monthlySummary, queryFn: fetchMonthlySummary })
}

export function useAccounts() {
  return useQuery({ queryKey: queryKeys.accounts, queryFn: fetchAccounts })
}

export function useFinanceOverview() {
  const { data: accounts = [], isLoading: loadingAccounts } = useAccounts()
  const { data: transactions = [], isLoading: loadingTransactions } = useAllTransactions()

  const { data: transfers = [] } = useTransfers()

  const totalBalance = computeTotalWealth(accounts, transactions, transfers)
  const cashFlow = computeCurrentMonthCashFlow(transactions)

  return {
    isLoading: loadingAccounts || loadingTransactions,
    totalBalance,
    unknownAccounts: listUnknownBalances(accounts),
    leftThisMonth: cashFlow.net,
    expenseThisMonth: cashFlow.expense,
  }
}

export function useTransfers() {
  return useQuery({ queryKey: queryKeys.accountTransfers, queryFn: fetchTransfers })
}

function invalidateFinance(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: queryKeys.transactions })
  queryClient.invalidateQueries({ queryKey: queryKeys.allTransactions })
  queryClient.invalidateQueries({ queryKey: queryKeys.monthlySummary })
  queryClient.invalidateQueries({ queryKey: queryKeys.balance })
  queryClient.invalidateQueries({ queryKey: queryKeys.currentMonthExpense })
  queryClient.invalidateQueries({ queryKey: queryKeys.moneyPlan })
  queryClient.invalidateQueries({ queryKey: queryKeys.openMoneyEntries })
  queryClient.invalidateQueries({ queryKey: queryKeys.automaticEntries })
  queryClient.invalidateQueries({ queryKey: queryKeys.categoryRules })
}

export function useAddTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: TablesInsert<'transactions'>) => insertTransaction(input),
    onSuccess: () => {
      invalidateFinance(queryClient)
    },
  })
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removeTransaction(id),
    onSuccess: () => {
      invalidateFinance(queryClient)
    },
  })
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (params: { id: string; patch: TablesUpdate<'transactions'> }) =>
      updateTransaction(params.id, params.patch),
    onSuccess: () => {
      invalidateFinance(queryClient)
    },
  })
}

export function useAddAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: TablesInsert<'accounts'>) => insertAccount(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts })
      invalidateFinance(queryClient)
    },
  })
}

export function useUpdateAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (params: { id: string; patch: TablesUpdate<'accounts'> }) =>
      updateAccount(params.id, params.patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts })
      invalidateFinance(queryClient)
    },
  })
}

export function useSetAccountBalance() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: setAccountBalance,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.accounts }),
  })
}

export function useDeleteAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removeAccount(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts })
      invalidateFinance(queryClient)
    },
  })
}

export function useCurrentBalance() {
  return useQuery({ queryKey: queryKeys.balance, queryFn: fetchCurrentBalance })
}

export function useCurrentMonthExpense() {
  return useQuery({
    queryKey: queryKeys.currentMonthExpense,
    queryFn: fetchCurrentMonthExpense,
  })
}
