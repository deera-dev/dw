import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ListRow } from '@/shared/ui/list-row'
import type { Transfer } from './account-balance'

type TransferRowProps = {
  transfer: Transfer
  accountName: (id: string) => string | undefined
  day?: string | null
  isAutomatic: boolean
  onOpen: () => void
}

export function TransferRow({
  transfer,
  accountName,
  day,
  isAutomatic,
  onOpen,
}: TransferRowProps) {
  const details = [
    day,
    messages.money.notCounted,
    transfer.description,
    isAutomatic && messages.automation.byItself,
  ].filter(Boolean)

  return (
    <ListRow
      title={messages.money.movedBetween(
        accountName(transfer.from_account_id) ?? '',
        accountName(transfer.to_account_id) ?? '',
      )}
      detail={details.join(' · ')}
      value={formatNumber(transfer.amount)}
      onOpen={onOpen}
    />
  )
}
