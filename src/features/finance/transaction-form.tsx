import { type FormEvent, useRef } from 'react'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Choices } from '@/shared/ui/choices'
import { Field } from '@/shared/ui/field'
import { FormMessage } from '@/shared/ui/form-message'
import { RemoveButton } from '@/shared/ui/remove-button'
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
  const form = useTransactionForm(edited, onClose)
  const { values, change, accounts } = form
  const amountInput = useRef<HTMLInputElement>(null)
  const hasAccounts = accounts.length > 0

  const suggestions = useCategorySuggestions(values.type)

  function submit(event: FormEvent) {
    event.preventDefault()
    form.save({ addAnother: false })
  }

  async function saveThenNext() {
    await form.save({ addAnother: true })
    amountInput.current?.focus()
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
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
      {hasAccounts ? (
        <Choices
          label={messages.money.account}
          options={accounts.map(({ id, name }) => ({ value: id, label: name }))}
          value={form.accountId}
          onChange={(accountId) => change({ accountId })}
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
      <FormMessage
        problem={form.problem}
        success={form.justSaved ? messages.actions.saved : null}
      />
      <div className="flex flex-col gap-1">
        <Button type="submit" busy={form.isSaving} disabled={!hasAccounts}>
          {messages.actions.save}
        </Button>
        {edited ? (
          <RemoveButton
            question={`${messages.money.deleteTransaction} ${edited.category}, ${formatRupiah(edited.amount)}`}
            busy={form.isRemoving}
            onRemove={form.remove}
          />
        ) : (
          <Button quiet disabled={form.isSaving || !hasAccounts} onClick={saveThenNext}>
            {messages.actions.saveAndAddAnother}
          </Button>
        )}
        <Button quiet onClick={onClose}>
          {messages.actions.cancel}
        </Button>
      </div>
    </form>
  )
}
