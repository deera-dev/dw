import { useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import type { MoneyEntry } from '../review/api'
import { EntryHeading } from '../review/entry-heading'
import { MatchQuestion } from '../review/match-question'
import { MissingDetails } from '../review/missing-details'
import { useReviewEntry } from '../review/use-review'
import { useCategorySuggestions } from '../use-category-suggestions'

const text = messages.question

function CategoryQuestion({
  entry,
  onOther,
}: {
  entry: MoneyEntry
  onOther: () => void
}) {
  const review = useReviewEntry()
  const suggestions = useCategorySuggestions(
    entry.direction === 'in' ? 'pemasukan' : 'pengeluaran',
  )
  const save = (category: string) =>
    review.mutate({
      id: entry.id,
      action: 'save',
      category,
      accountId: entry.account_id,
      remember: Boolean(entry.merchant ?? entry.note),
    })

  return (
    <div className="flex flex-col gap-4">
      <EntryHeading entry={entry} />
      <div className="grid grid-cols-2 gap-2">
        {suggestions.map((category) => (
          <button
            key={category}
            type="button"
            disabled={review.isPending}
            onClick={() => save(category)}
            className="press min-h-15 break-words rounded-panel bg-raised px-4 py-2 font-bold disabled:opacity-60"
          >
            {category}
          </button>
        ))}
      </div>
      <FormMessage
        problem={
          review.isError
            ? `${messages.errors.notSaved}. ${describeError(review.error)}`
            : null
        }
      />
      <Button quiet onClick={onOther}>
        {text.other}
      </Button>
    </div>
  )
}

export function EntryQuestion({ entry }: { entry: MoneyEntry }) {
  const [wantsForm, setWantsForm] = useState(false)
  const isAboutDetails = entry.reason === 'category' || entry.reason === 'account'
  if (!isAboutDetails) return <MatchQuestion entry={entry} />
  if (wantsForm || !entry.account_id) return <MissingDetails entry={entry} />
  return <CategoryQuestion entry={entry} onOther={() => setWantsForm(true)} />
}
