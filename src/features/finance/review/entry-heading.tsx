import { formatMoment, formatNumber } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { usePeople } from '@/shared/use-people'
import { useAccounts } from '../use-finance'
import type { MoneyEntry } from './api'

export function nameOf({ merchant, note, direction }: MoneyEntry): string {
  return merchant ?? note ?? messages.review.unnamed[direction === 'in' ? 'in' : 'out']
}

export function EntryHeading({ entry }: { entry: MoneyEntry }) {
  const people = usePeople()
  const { data: accounts = [] } = useAccounts()
  const details = [
    people.find(({ id }) => id === entry.person_id)?.name,
    accounts.find(({ id }) => id === entry.account_id)?.name,
    formatMoment(entry.occurred_at, toDateKey(new Date())),
  ].filter(Boolean)

  return (
    <div>
      <h2 className="flex items-baseline justify-between gap-3 font-bold">
        <span className="min-w-0 break-words">{nameOf(entry)}</span>{' '}
        <span className="shrink-0">
          {entry.direction === 'in' ? '+' : ''}
          {formatNumber(entry.amount)}
        </span>
      </h2>
      <p className="text-faint text-sm">{details.join(' · ')}</p>
    </div>
  )
}
