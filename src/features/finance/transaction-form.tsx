import { useEffect, useRef } from 'react'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import type { Transaction } from './account-balance'
import { CategoryField } from './category-field'
import { useCategorySuggestions } from './use-category-suggestions'
import { type TransactionType, useTransactionForm } from './use-transaction-form'

const TYPES: { value: TransactionType | 'transfer'; label: string }[] = [
  { value: 'pengeluaran', label: messages.money.expense },
  { value: 'pemasukan', label: messages.money.income },
  { value: 'transfer', label: messages.money.transfer },
]

type TransactionFormProps = {
  edited: Transaction | undefined
  onClose: () => void
  onAddAccount: () => void
  onTransfer?: () => void
}

export function TransactionForm({
  edited,
  onClose,
  onAddAccount,
  onTransfer,
}: TransactionFormProps) {
  const { values, change, accounts, accountId, save, remove } = useTransactionForm(edited)
  const suggestions = useCategorySuggestions(values.type)
  const amountInput = useRef<HTMLInputElement>(null)
  const isNew = !edited

  useEffect(() => {
    if (isNew) amountInput.current?.focus()
  }, [isNew])

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: `${messages.money.deleteTransaction} ${edited.category}, ${formatRupiah(edited.amount)}`,
          remove: () => remove(edited.id),
        }
      }
    >
      <Choices
        label={messages.money.kind}
        options={TYPES.filter(({ value }) => value !== 'transfer' || onTransfer)}
        value={values.type}
        onChange={(type) => (type === 'transfer' ? onTransfer?.() : change({ type }))}
      />
      <Field
        ref={amountInput}
        label={messages.money.amount}
        inputMode="numeric"
        autoComplete="off"
        value={values.amount ? formatNumber(Number(values.amount)) : ''}
        onChange={({ target }) => change({ amount: target.value.replace(/\D/g, '') })}
      />
      <CategoryField
        value={values.category}
        suggestions={suggestions}
        onChange={(category) => change({ category })}
      />
      {accounts.length > 0 ? (
        <Choices
          label={messages.money.account}
          options={accounts.map(({ id, name }) => ({ value: id, label: name }))}
          value={accountId}
          onChange={(account) => change({ accountId: account })}
        />
      ) : (
        <div className="flex flex-col gap-2">
          <p>{messages.money.accountFirst}</p>
          <Button onClick={onAddAccount}>{messages.actions.addAccount}</Button>
        </div>
      )}
      <Field
        label={messages.money.note}
        autoComplete="off"
        value={values.description}
        onChange={({ target }) => change({ description: target.value })}
      />
    </EntryForm>
  )
}
