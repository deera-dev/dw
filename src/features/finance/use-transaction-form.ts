import { useState } from 'react'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import type { Transaction } from './account-balance'
import { usualAccountId } from './transaction-list'
import {
  useAccounts,
  useAddTransaction,
  useAllTransactions,
  useDeleteTransaction,
  useUpdateTransaction,
} from './use-finance'

export type TransactionType = 'pengeluaran' | 'pemasukan'

type Values = {
  type: TransactionType
  amount: string
  category: string
  description: string
  accountId: string | null
}

const EMPTY: Values = {
  type: 'pengeluaran',
  amount: '',
  category: '',
  description: '',
  accountId: null,
}

function valuesOf(transaction: Transaction): Values {
  return {
    type: transaction.type as TransactionType,
    amount: String(transaction.amount),
    category: transaction.category,
    description: transaction.description ?? '',
    accountId: transaction.account_id,
  }
}

export function useTransactionForm(edited: Transaction | undefined) {
  const userId = useUserId()
  const [values, setValues] = useState(edited ? valuesOf(edited) : EMPTY)
  const { data: accounts = [] } = useAccounts()
  const { data: transactions = [] } = useAllTransactions()
  const addTransaction = useAddTransaction()
  const updateTransaction = useUpdateTransaction()
  const deleteTransaction = useDeleteTransaction()

  const accountIds = accounts.map(({ id }) => id)
  const accountId =
    values.accountId ?? (edited ? null : usualAccountId(transactions, accountIds, userId))

  function change(patch: Partial<Values>) {
    setValues((current) => ({ ...current, ...patch }))
  }

  function save() {
    const amount = Number(values.amount)
    if (!(amount > 0)) return messages.money.amountMissing
    if (!accountId) return messages.money.accountMissing
    const saved = {
      type: values.type,
      amount,
      category: values.category.trim() || messages.money.otherCategory,
      description: values.description.trim() || null,
      account_id: accountId,
    }
    if (edited) return updateTransaction.mutateAsync({ id: edited.id, patch: saved })
    return addTransaction.mutateAsync({
      ...saved,
      recorded_by: userId,
      transaction_date: toDateKey(new Date()),
    })
  }

  return {
    values,
    change,
    accounts,
    accountId,
    save,
    remove: (id: string) => deleteTransaction.mutateAsync(id),
  }
}
