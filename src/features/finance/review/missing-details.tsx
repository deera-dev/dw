import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Choices } from '@/shared/ui/choices'
import { FormMessage } from '@/shared/ui/form-message'
import { AccountPicker } from '../account-picker'
import { CategoryField } from '../category-field'
import { useCategorySuggestions } from '../use-category-suggestions'
import type { MoneyEntry } from './api'
import { EntryHeading } from './entry-heading'
import { type MoneyKind, useMissingDetails } from './use-missing-details'

export function MissingDetails({ entry }: { entry: MoneyEntry }) {
  const form = useMissingDetails(entry)
  const { kind, category, accountId, otherAccountId, remember } = form.values
  const isIncome = entry.direction === 'in'
  const suggestions = useCategorySuggestions(isIncome ? 'pemasukan' : 'pengeluaran')
  const kinds: { value: MoneyKind; label: string }[] = [
    { value: 'spending', label: messages.money[isIncome ? 'income' : 'expense'] },
    { value: 'transfer', label: messages.money.transfer },
  ]

  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
      <EntryHeading entry={entry} />
      <Choices
        label={messages.review.kind}
        options={kinds}
        value={kind}
        onChange={form.setKind}
      />
      {entry.account_id ? null : (
        <AccountPicker
          label={messages.money.account}
          value={accountId}
          onChange={form.setAccountId}
        />
      )}
      {kind === 'transfer' ? (
        <AccountPicker
          label={messages.money[isIncome ? 'fromAccount' : 'toAccount']}
          value={otherAccountId}
          except={accountId}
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
