import { useState } from 'react'
import { describeError } from '@/shared/describe-error'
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

export function useTransactionForm(edited: Transaction | undefined, onDone: () => void) {
  const userId = useUserId()
  const [values, setValues] = useState(edited ? valuesOf(edited) : EMPTY)
  const [problem, setProblem] = useState<string | null>(null)
  const [justSaved, setJustSaved] = useState(false)
  const { data: accounts = [] } = useAccounts()
  const { data: transactions = [] } = useAllTransactions()
  const addTransaction = useAddTransaction()
  const updateTransaction = useUpdateTransaction()
  const deleteTransaction = useDeleteTransaction()

  const accountIds = accounts.map(({ id }) => id)
  const accountId =
    values.accountId ?? (edited ? null : usualAccountId(transactions, accountIds, userId))

  function change(patch: Partial<Values>) {
    setProblem(null)
    setJustSaved(false)
    setValues((current) => ({ ...current, ...patch }))
  }

  async function save({ addAnother }: { addAnother: boolean }) {
    const amount = Number(values.amount)
    if (!userId) return
    if (!(amount > 0)) return setProblem(messages.money.amountMissing)
    if (!accountId) return setProblem(messages.money.accountMissing)
    const saved = {
      type: values.type,
      amount,
      category: values.category.trim() || messages.money.otherCategory,
      description: values.description.trim() || null,
      account_id: accountId,
    }
    try {
      if (edited) await updateTransaction.mutateAsync({ id: edited.id, patch: saved })
      else {
        await addTransaction.mutateAsync({
          ...saved,
          recorded_by: userId,
          transaction_date: toDateKey(new Date()),
        })
      }
      if (!addAnother) return onDone()
      setValues({ ...EMPTY, type: values.type, accountId })
      setJustSaved(true)
    } catch (error) {
      setProblem(`${messages.errors.notSaved}. ${describeError(error)}`)
    }
  }

  function remove() {
    if (!edited) return
    deleteTransaction.mutate(edited.id, {
      onSuccess: onDone,
      onError: (error) =>
        setProblem(`${messages.errors.notRemoved}. ${describeError(error)}`),
    })
  }

  return {
    values,
    change,
    accounts,
    transactions,
    accountId,
    problem,
    justSaved,
    save,
    remove,
    isSaving: addTransaction.isPending || updateTransaction.isPending,
    isRemoving: deleteTransaction.isPending,
  }
}
