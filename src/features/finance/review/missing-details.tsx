import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Choices } from '@/shared/ui/choices'
import { FormMessage } from '@/shared/ui/form-message'
import { CategoryField } from '../category-field'
import { useCategorySuggestions } from '../use-category-suggestions'
import { useAccounts } from '../use-finance'
import type { MoneyEntry } from './api'
import { EntryHeading } from './entry-heading'
import { type MoneyKind, useMissingDetails } from './use-missing-details'

export function MissingDetails({ entry }: { entry: MoneyEntry }) {
  const form = useMissingDetails(entry)
  const { kind, category, accountId, otherAccountId, remember } = form.values
  const { data: accounts = [] } = useAccounts()
  const isIncome = entry.direction === 'in'
  const suggestions = useCategorySuggestions(isIncome ? 'pemasukan' : 'pengeluaran')
  const options = accounts.map(({ id, name }) => ({ value: id, label: name }))
  const kinds: { value: MoneyKind; label: string }[] = [
    { value: 'spending', label: messages.money[isIncome ? 'income' : 'expense'] },
    { value: 'transfer', label: messages.money.transfer },
  ]

  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
      <EntryHeading entry={entry} />
      {accounts.length > 1 ? (
        <Choices
          label={messages.review.kind}
          options={kinds}
          value={kind}
          onChange={form.setKind}
        />
      ) : null}
      {entry.account_id ? null : (
        <Choices
          label={messages.money.account}
          options={options}
          value={accountId}
          onChange={form.setAccountId}
        />
      )}
      {kind === 'transfer' ? (
        <Choices
          label={messages.money[isIncome ? 'fromAccount' : 'toAccount']}
          options={options.filter(({ value }) => value !== accountId)}
          value={otherAccountId}
          onChange={form.setOtherAccountId}
        />
      ) : (
        <CategoryField
          value={category}
          suggestions={suggestions}
          onChange={form.setCategory}
        />
      )}
      {form.learnsFrom ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={remember}
            onChange={({ target }) => form.setRemember(target.checked)}
            className="size-6 shrink-0 accent-action"
          />
          <span className="min-w-0 break-words">
            {messages.review.remember(form.learnsFrom)}
          </span>
        </label>
      ) : null}
      <FormMessage problem={form.problem} />
      <Button type="submit" busy={form.isSaving}>
        {messages.actions.save}
      </Button>
    </form>
  )
}
