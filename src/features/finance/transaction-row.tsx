import { formatNumber } from '@/shared/format'
import { ListRow } from '@/shared/ui/list-row'
import type { Transaction } from './account-balance'

type TransactionRowProps = {
  transaction: Transaction
  accountName: string | undefined
  day?: string | null
  onOpen: () => void
}

export function TransactionRow({
  transaction,
  accountName,
  day,
  onOpen,
}: TransactionRowProps) {
  const details = [day, accountName, transaction.description].filter(Boolean)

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
