import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ListRow } from '@/shared/ui/list-row'
import type { Transaction } from './account-balance'

type TransactionRowProps = {
  transaction: Transaction
  accountName: string | undefined
  day?: string | null
  isAutomatic: boolean
  onOpen: () => void
}

export function TransactionRow({
  transaction,
  accountName,
  day,
  isAutomatic,
  onOpen,
}: TransactionRowProps) {
  const details = [
    day,
    accountName,
    transaction.description,
    isAutomatic && messages.automation.byItself,
  ].filter(Boolean)

  const sign = transaction.type === 'pemasukan' ? '+' : ''

  return (
    <ListRow
      title={transaction.category}
      detail={details.join(' · ')}
      value={`${sign}${formatNumber(transaction.amount)}`}
      onOpen={onOpen}
    />
  )
}
