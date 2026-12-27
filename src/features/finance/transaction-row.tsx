import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { ListRow } from '@/shared/ui/list-row'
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

  const sign = transaction.type === 'pemasukan' ? '+' : ''

  return (
    <ListRow
      mark={person?.key ?? 'nobody'}
      title={transaction.category}
      detail={details.join(' · ')}
      value={`${sign}${formatNumber(transaction.amount)}`}
      onOpen={onOpen}
    />
  )
}
