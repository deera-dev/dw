import { formatMoment } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useMailOrigins } from '../automation/use-automation'
import { SignedAmount } from '../signed-amount'
import { useAccounts } from '../use-finance'
import type { MoneyEntry } from './api'

export function nameOf({ merchant, note, direction }: MoneyEntry): string {
  return merchant ?? note ?? messages.review.unnamed[direction === 'in' ? 'in' : 'out']
}

export function EntryHeading({ entry }: { entry: MoneyEntry }) {
  const { data: accounts = [] } = useAccounts()
  const { data: origins = [] } = useMailOrigins()
  const details = [
    accounts.find(({ id }) => id === entry.account_id)?.name ??
      origins.find(({ id }) => id === entry.origin_id)?.bank,
    formatMoment(entry.occurred_at, toDateKey(new Date())),
  ].filter(Boolean)

  return (
    <div>
      <h2 className="flex items-baseline justify-between gap-3 font-bold">
        <span className="min-w-0 break-words">{nameOf(entry)}</span>{' '}
        <span className="shrink-0">
          <SignedAmount
            direction={entry.direction === 'in' ? 'in' : 'out'}
            amount={entry.amount}
          />
        </span>
      </h2>
      <p className="text-faint text-sm">{details.join(' · ')}</p>
    </div>
  )
}
