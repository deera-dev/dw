import {
  computeAccountBalance,
  isBalanceUnknown,
} from '@/features/finance/account-balance'
import {
  fetchAccounts,
  fetchAllTransactions,
  fetchTransfers,
} from '@/features/finance/api'
import { queryKeys } from '@/shared/query-keys'
import type { ToolContext } from './tool'

const FRESH_MS = 30_000

export function loadTransactions({ queryClient }: ToolContext) {
  return queryClient.fetchQuery({
    queryKey: queryKeys.allTransactions,
    queryFn: fetchAllTransactions,
    staleTime: FRESH_MS,
  })
}

export async function loadBalances(context: ToolContext) {
  const [accounts, transfers, transactions] = await Promise.all([
    fetchAccounts(),
    fetchTransfers(),
    loadTransactions(context),
  ])
  return accounts.map((account) => ({
    name: account.name,
    balance: isBalanceUnknown(account)
      ? null
      : computeAccountBalance(account, transactions, transfers),
  }))
}
