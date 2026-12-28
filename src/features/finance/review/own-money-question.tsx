import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import type { MoneyEntry } from './api'
import { EntryHeading, nameOf } from './entry-heading'
import { useReviewEntry } from './use-review'

const { review: text, errors } = messages

export function OwnMoneyQuestion({ entry }: { entry: MoneyEntry }) {
  const review = useReviewEntry()
  const ask = text.whoseMoney[entry.direction === 'in' ? 'in' : 'out']
  const answer = (action: 'same' | 'separate') => review.mutate({ id: entry.id, action })

  return (
    <div className="flex flex-col gap-3">
      <EntryHeading entry={entry} />
      <p>{ask(nameOf(entry))}</p>
      <p className="text-muted">{text.whoseMoneyHint}</p>
      <FormMessage
        problem={
          review.isError ? `${errors.notSaved}. ${describeError(review.error)}` : null
        }
      />
      <div className="flex gap-2">
        <Button busy={review.isPending} onClick={() => answer('same')}>
          {text.isOurs}
        </Button>
        <Button
          quiet
          className="bg-raised"
          disabled={review.isPending}
          onClick={() => answer('separate')}
        >
          {text.isTheirs}
        </Button>
      </div>
    </div>
  )
}
