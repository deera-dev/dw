import { type FormEvent, useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Choices } from '@/shared/ui/choices'
import { FormMessage } from '@/shared/ui/form-message'
import { CategoryField } from '../category-field'
import { useCategorySuggestions } from '../use-category-suggestions'
import { useAccounts } from '../use-finance'
import type { MoneyEntry } from './api'
import { EntryHeading } from './entry-heading'
import { useReviewEntry } from './use-review'

export function MissingDetails({ entry }: { entry: MoneyEntry }) {
  const [category, setCategory] = useState(entry.category ?? '')
  const [accountId, setAccountId] = useState(entry.account_id)
  const [remember, setRemember] = useState(true)
  const [problem, setProblem] = useState<string | null>(null)
  const { data: accounts = [] } = useAccounts()
  const suggestions = useCategorySuggestions(
    entry.direction === 'in' ? 'pemasukan' : 'pengeluaran',
  )
  const review = useReviewEntry()
  const learnsFrom = entry.merchant ?? entry.note

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!category.trim()) return setProblem(messages.review.categoryMissing)
    if (!accountId) return setProblem(messages.money.accountMissing)
    setProblem(null)
    try {
      await review.mutateAsync({
        id: entry.id,
        action: 'save',
        category: category.trim(),
        accountId,
        remember: remember && Boolean(learnsFrom),
      })
    } catch (error) {
      setProblem(`${messages.errors.notSaved}. ${describeError(error)}`)
    }
  }

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4">
      <EntryHeading entry={entry} />
      <CategoryField value={category} suggestions={suggestions} onChange={setCategory} />
      {entry.account_id ? null : (
        <Choices
          label={messages.money.account}
          options={accounts.map(({ id, name }) => ({ value: id, label: name }))}
          value={accountId}
          onChange={setAccountId}
        />
      )}
      {learnsFrom ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={remember}
            onChange={({ target }) => setRemember(target.checked)}
            className="size-6 shrink-0 accent-action"
          />
          <span className="min-w-0 break-words">
            {messages.review.remember(learnsFrom)}
          </span>
        </label>
      ) : null}
      <FormMessage problem={problem} />
      <Button type="submit" busy={review.isPending}>
        {messages.actions.save}
      </Button>
    </form>
  )
}
