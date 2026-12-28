import { useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { AmountField } from '@/shared/ui/amount-field'
import { Choices } from '@/shared/ui/choices'
import { FormMessage } from '@/shared/ui/form-message'
import { AccountPicker } from '../account-picker'
import { usualAccountId } from '../transaction-list'
import { useCategorySuggestions } from '../use-category-suggestions'
import { useAccounts, useAddTransaction, useAllTransactions } from '../use-finance'
import type { TransactionType } from '../use-transaction-form'

const text = messages.missed

const DIRECTIONS: { value: TransactionType; label: string }[] = [
  { value: 'pengeluaran', label: messages.money.expense },
  { value: 'pemasukan', label: messages.money.income },
]

type MissedEntryProps = { day: string; onSaved: () => void }

export function MissedEntry({ day, onSaved }: MissedEntryProps) {
  const userId = useUserId()
  const [type, setType] = useState<TransactionType>('pengeluaran')
  const [digits, setDigits] = useState('')
  const [chosenAccount, setChosenAccount] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const { data: accounts = [] } = useAccounts()
  const { data: transactions = [] } = useAllTransactions()
  const suggestions = useCategorySuggestions(type)
  const add = useAddTransaction()
  const amount = Number(digits)
  const accountId =
    chosenAccount ??
    usualAccountId(
      transactions,
      accounts.map(({ id }) => id),
      userId,
    )
  const categories = [
    ...suggestions.filter((category) => category !== messages.money.otherCategory),
    messages.money.otherCategory,
  ]

  function save(category: string) {
    add.mutate(
      {
        type,
        amount,
        category,
        description: null,
        account_id: accountId,
        recorded_by: userId,
        transaction_date: day,
      },
      {
        onSuccess: () => {
          setSaved(text.saved(category, formatRupiah(amount)))
          setDigits('')
          onSaved()
        },
      },
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Choices
        label={messages.money.kind}
        options={DIRECTIONS}
        value={type}
        onChange={setType}
      />
      <AmountField label={messages.money.amount} digits={digits} onChange={setDigits} />
      <FormMessage
        problem={
          add.isError ? `${messages.errors.notSaved}. ${describeError(add.error)}` : null
        }
        success={amount > 0 ? null : saved}
      />
      {amount > 0 ? (
        <>
          <AccountPicker
            label={messages.money.account}
            value={accountId}
            onChange={setChosenAccount}
          />
          {accountId ? (
            <fieldset className="min-w-0">
              <legend className="mb-1.5 px-1 font-medium text-muted">
                {text.pickCategory}
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    disabled={add.isPending}
                    onClick={() => save(category)}
                    className="press min-h-15 break-words rounded-panel bg-raised px-4 py-2 font-bold disabled:opacity-60"
                  >
                    {category}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
