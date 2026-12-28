import { describeError } from '@/shared/describe-error'
import { formatDay, formatNumber } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import type { Transaction } from '../account-balance'
import { useAccounts, useAllTransactions } from '../use-finance'
import type { MoneyEntry } from './api'
import { EntryHeading } from './entry-heading'
import { OwnMoneyQuestion } from './own-money-question'
import { useReviewEntry } from './use-review'

function describe(transaction: Transaction, accountName: string | undefined): string {
  return [
    transaction.description ?? transaction.category,
    formatNumber(transaction.amount),
    accountName,
    formatDay(transaction.transaction_date.slice(0, 10), toDateKey(new Date())),
  ]
    .filter(Boolean)
    .join(', ')
}

export function MatchQuestion({ entry }: { entry: MoneyEntry }) {
  const { data: transactions = [] } = useAllTransactions()
  const { data: accounts = [] } = useAccounts()
  const review = useReviewEntry()
  const match = transactions.find(({ id }) => id === entry.matched_transaction_id)
  const isTransfer = entry.reason === 'possible_transfer'
  const { review: text } = messages
  if (isTransfer && !entry.matched_transaction_id)
    return <OwnMoneyQuestion entry={entry} />

  const answer = (action: 'same' | 'separate') => review.mutate({ id: entry.id, action })

  function question(found: Transaction): string {
    const account = accounts.find(({ id }) => id === found.account_id)
    const what = describe(found, account?.name)
    return isTransfer ? text.maybeTransfer(what) : text.alreadyRecorded(what)
  }

  return (
    <div className="flex flex-col gap-3">
      <EntryHeading entry={entry} />
      {match ? <p>{question(match)}</p> : null}
      <FormMessage
        problem={
          review.isError
            ? `${messages.errors.notSaved}. ${describeError(review.error)}`
            : null
        }
      />
      <div className="flex gap-2">
        {match ? (
          <Button busy={review.isPending} onClick={() => answer('same')}>
            {isTransfer ? text.isTransfer : text.same}
          </Button>
        ) : null}
        <Button
          quiet
          className="bg-raised"
          disabled={review.isPending}
          onClick={() => answer('separate')}
        >
          {isTransfer ? text.notTransfer : text.separate}
        </Button>
      </div>
    </div>
  )
}
