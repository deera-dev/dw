import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { useListChoice } from '@/shared/ui/list-choices'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { PageAction } from '@/shared/ui/page-action'
import { Sheet } from '@/shared/ui/sheet'
import { useListSearch } from '@/shared/ui/use-list-search'
import { useOverlay } from '@/shared/use-overlay'
import { NEW_ACCOUNT } from './accounts-page'
import { MonthOverview } from './month-overview'
import { RecordList } from './record-list'
import { isSortedByAmount, recordSearch, TRANSACTIONS_LIST } from './record-search'
import { ReviewStrip } from './review/review-strip'
import { TransactionForm } from './transaction-form'
import { TransferForm } from './transfer-form'
import { useAccounts, useAllTransactions, useTransfers } from './use-finance'

const NEW_TRANSACTION = 'transaction-new'
const NEW_TRANSFER = 'transfer-new'

export function TransactionsPage() {
  const navigate = useNavigate()
  const { overlay, open, swap, close } = useOverlay()
  const { data: transactions, isError } = useAllTransactions()
  const { data: transfers = [] } = useTransfers()
  const { data: accounts = [] } = useAccounts()
  const edited = transactions?.find(({ id }) => id === overlay)
  const editedTransfer = transfers.find(({ id }) => id === overlay)
  const records = transactions && [...transactions, ...transfers]
  const { choice } = useListChoice(TRANSACTIONS_LIST)
  const { field, found } = useListSearch(records, recordSearch(records ?? [], accounts))
  const accountName = (accountId: string | null) =>
    accounts.find(({ id }) => id === accountId)?.name

  return (
    <>
      <MonthOverview />
      <ReviewStrip />
      <div className="px-gutter pt-3">
        {field}
        {isError ? <LoadError /> : null}
        {found?.length === 0 ? (
          <p className="pt-4 text-muted">
            {records?.length ? messages.list.nothing : messages.money.noTransactions}
          </p>
        ) : null}
      </div>
      {records || isError ? null : <LoadingRows />}
      <RecordList
        records={found ?? []}
        accountName={accountName}
        isGrouped={!isSortedByAmount(choice.sort)}
        onOpen={open}
      />
      <PageAction>
        <Button onClick={() => open(NEW_TRANSACTION)}>
          {messages.actions.addExpense}
        </Button>
      </PageAction>
      <Sheet
        title={edited ? messages.money.editTransaction : messages.money.newTransaction}
        open={overlay === NEW_TRANSACTION || Boolean(edited)}
        onClose={close}
      >
        <TransactionForm
          edited={edited}
          onClose={close}
          {...(!edited && { onTransfer: () => swap(NEW_TRANSFER) })}
          onAddAccount={() =>
            navigate({
              to: '/money/accounts',
              replace: true,
              state: { overlay: NEW_ACCOUNT },
            })
          }
        />
      </Sheet>
      <Sheet
        title={editedTransfer ? messages.money.editTransfer : messages.money.transfer}
        open={overlay === NEW_TRANSFER || Boolean(editedTransfer)}
        onClose={close}
      >
        <TransferForm edited={editedTransfer} accounts={accounts} onClose={close} />
      </Sheet>
    </>
  )
}
