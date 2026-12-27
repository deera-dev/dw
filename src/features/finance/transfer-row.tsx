import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ListRow } from '@/shared/ui/list-row'
import type { Transfer } from './account-balance'

type TransferRowProps = {
  transfer: Transfer
  accountName: (id: string) => string | undefined
  onOpen: () => void
}

export function TransferRow({ transfer, accountName, onOpen }: TransferRowProps) {
  const details = [
    messages.money.betweenAccounts(
      accountName(transfer.from_account_id) ?? '',
      accountName(transfer.to_account_id) ?? '',
    ),
    transfer.description,
  ].filter(Boolean)

  return (
    <ListRow
      title={messages.money.transfer}
      detail={details.join(' · ')}
      value={formatNumber(transfer.amount)}
      onOpen={onOpen}
    />
  )
}
