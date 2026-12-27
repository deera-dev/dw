import { useState } from 'react'
import { useAuthStore } from '../../../shared/auth/authStore'
import { showAlert } from '../../../shared/lib/confirm'
import { describeError } from '../../../shared/lib/describeError'
import { toDateKey } from '../../../shared/lib/localDate'
import { messages } from '../../../shared/messages'
import { usualAccountId } from '../lib/transactionList'
import { useTransactionFormStore } from '../store/transactionFormStore'
import {
  useAccounts,
  useAddTransaction,
  useAllTransactions,
  useUpdateTransaction,
} from './useFinance'

export function useTransactionForm() {
  const userId = useAuthStore((s) => s.session?.user.id)
  const form = useTransactionFormStore()
  const { data: accounts = [] } = useAccounts()
  const { data: transactions = [] } = useAllTransactions()
  const addTransaction = useAddTransaction()
  const updateTransaction = useUpdateTransaction()
  const [problem, setProblem] = useState<string | null>(null)
  const [justSaved, setJustSaved] = useState(false)

  const accountIds = accounts.map(({ id }) => id)
  const accountId =
    form.accountId ??
    (form.editingId ? null : usualAccountId(transactions, accountIds, userId))
  const amount = Number(form.amount)

  async function save({ addAnother }: { addAnother: boolean }) {
    setJustSaved(false)
    if (!userId) return
    if (!(amount > 0)) return setProblem(messages.money.amountMissing)
    if (!accountId) return setProblem(messages.money.accountMissing)
    setProblem(null)
    const values = {
      type: form.type,
      amount,
      category: form.category.trim() || messages.money.otherCategory,
      description: form.description.trim() || null,
      account_id: accountId,
    }
    try {
      if (form.editingId) {
        await updateTransaction.mutateAsync({ id: form.editingId, patch: values })
      } else {
        await addTransaction.mutateAsync({
          ...values,
          recorded_by: userId,
          transaction_date: toDateKey(new Date()),
        })
      }
      if (addAnother) {
        form.startNext(accountId)
        setJustSaved(true)
      } else {
        form.finish()
      }
    } catch (error) {
      showAlert(messages.errors.notSaved, describeError(error))
    }
  }

  function close() {
    setProblem(null)
    setJustSaved(false)
    form.closeModal()
  }

  return {
    form,
    accounts,
    transactions,
    accountId,
    problem,
    justSaved,
    isSaving: addTransaction.isPending || updateTransaction.isPending,
    save,
    close,
  }
}
