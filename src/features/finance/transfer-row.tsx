import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { ListRow } from '@/shared/ui/list-row'
import type { Transfer } from './account-balance'

type TransferRowProps = {
  transfer: Transfer
  person: Person | undefined
  accountName: (id: string) => string | undefined
  onOpen: () => void
}

export function TransferRow({ transfer, person, accountName, onOpen }: TransferRowProps) {
  const details = [
    person?.name ?? messages.money.someone,
    messages.money.betweenAccounts(
      accountName(transfer.from_account_id) ?? '',
      accountName(transfer.to_account_id) ?? '',
    ),
    transfer.description,
  ].filter(Boolean)

  return (
    <ListRow
      mark="nobody"
      title={messages.money.transfer}
      detail={details.join(' · ')}
      value={formatNumber(transfer.amount)}
      onOpen={onOpen}
    />
  )
}
