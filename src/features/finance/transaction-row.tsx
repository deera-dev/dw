import { messages } from '@/shared/messages'
import { ListRow } from '@/shared/ui/list-row'
import type { Transaction } from './account-balance'
import { directionOf, SignedAmount } from './signed-amount'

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

  return (
    <ListRow
      title={transaction.category}
      detail={details.join(' · ')}
      value={
        <SignedAmount
          direction={directionOf(transaction.type)}
          amount={transaction.amount}
        />
      }
      onOpen={onOpen}
    />
  )
}
