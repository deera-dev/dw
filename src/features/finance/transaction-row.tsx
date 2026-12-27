import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { personFill } from '@/shared/person-classes'
import type { Transaction } from './account-balance'

type TransactionRowProps = {
  transaction: Transaction
  person: Person | undefined
  accountName: string | undefined
  onOpen: () => void
}

export function TransactionRow({
  transaction,
  person,
  accountName,
  onOpen,
}: TransactionRowProps) {
  const details = [
    person?.name ?? messages.money.someone,
    accountName,
    transaction.description,
  ].filter(Boolean)

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-15 w-full items-center gap-3.5 px-gutter py-2.5 text-left -outline-offset-3 active:bg-raised"
      >
        <span
          aria-hidden
          className={`h-10 w-2 shrink-0 rounded-sm ${person ? personFill[person.key] : 'bg-line'}`}
        />
        <span className="min-w-0 flex-1">
          <span className="block break-words font-bold">{transaction.category}</span>{' '}
          <span className="line-clamp-2 text-faint text-sm">{details.join(' · ')}</span>
        </span>{' '}
        <span className="shrink-0 font-bold">
          {transaction.type === 'pemasukan' ? '+' : ''}
          {formatNumber(transaction.amount)}
        </span>
      </button>
    </li>
  )
}
