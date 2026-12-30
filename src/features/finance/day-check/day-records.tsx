import { messages } from '@/shared/messages'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { RecordList } from '../record-list'
import { TransactionForm } from '../transaction-form'
import { dayOf } from '../transaction-list'
import { TransferForm } from '../transfer-form'
import { useAccounts, useAllTransactions, useTransfers } from '../use-finance'

export function DayRecords({ day }: { day: string }) {
  const { overlay, open, close } = useOverlay()
  const { data: transactions = [] } = useAllTransactions()
  const { data: transfers = [] } = useTransfers()
  const { data: accounts = [] } = useAccounts()
  const transaction = transactions.find(({ id }) => id === overlay)
  const transfer = transfers.find(({ id }) => id === overlay)
  const records = [...transactions, ...transfers].filter((one) => dayOf(one) === day)

  return (
    <>
      <RecordList
        records={records}
        accountName={(id) => accounts.find((account) => account.id === id)?.name}
        isGrouped
        onOpen={open}
      />
      <Sheet
        title={messages.money.editTransaction}
        open={Boolean(transaction)}
        onClose={close}
      >
        <TransactionForm edited={transaction} onClose={close} />
      </Sheet>
      <Sheet title={messages.money.editTransfer} open={Boolean(transfer)} onClose={close}>
        <TransferForm edited={transfer} onClose={close} />
      </Sheet>
    </>
  )
}
