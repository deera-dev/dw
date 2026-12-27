import { useNavigate } from '@tanstack/react-router'
import { formatDay } from '@/shared/format'
import { groupByDay } from '@/shared/group-by-day'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { LoadError } from '@/shared/ui/load-error'
import { PageAction } from '@/shared/ui/page-action'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import { NEW_ACCOUNT } from './accounts-page'
import { MonthOverview } from './month-overview'
import { ReviewStrip } from './review/review-strip'
import { TransactionForm } from './transaction-form'
import { dayOf, mergeRecords } from './transaction-list'
import { TransactionRow } from './transaction-row'
import { TransferForm } from './transfer-form'
import { TransferRow } from './transfer-row'
import { useAccounts, useTransactions, useTransfers } from './use-finance'

const NEW_TRANSACTION = 'transaction-new'
const NEW_TRANSFER = 'transfer-new'

export function TransactionsPage() {
  const navigate = useNavigate()
  const { overlay, open, swap, close } = useOverlay()
  const people = usePeople()
  const { data: transactions, isError } = useTransactions()
  const { data: transfers = [] } = useTransfers()
  const { data: accounts = [] } = useAccounts()
  const today = toDateKey(new Date())
  const edited = transactions?.find(({ id }) => id === overlay)
  const editedTransfer = transfers.find(({ id }) => id === overlay)
  const records = mergeRecords(transactions ?? [], transfers)
  const personOf = (personId: string) => people.find(({ id }) => id === personId)
  const accountName = (accountId: string | null) =>
    accounts.find(({ id }) => id === accountId)?.name

  return (
    <>
      <MonthOverview />
      <ReviewStrip />
      {groupByDay(records, dayOf).map(({ date, items }) => (
        <section key={date}>
          <h2 className="px-gutter pt-5 pb-1 font-bold text-muted">
            {formatDay(date, today)}
          </h2>
          <ul>
            {items.map((record) =>
              'transfer_date' in record ? (
                <TransferRow
                  key={record.id}
                  transfer={record}
                  person={personOf(record.recorded_by)}
                  accountName={accountName}
                  onOpen={() => open(record.id)}
                />
              ) : (
                <TransactionRow
                  key={record.id}
                  transaction={record}
                  person={personOf(record.recorded_by)}
                  accountName={accountName(record.account_id)}
                  onOpen={() => open(record.id)}
                />
              ),
            )}
          </ul>
        </section>
      ))}
      <div className="px-gutter">
        {isError ? <LoadError /> : null}
        {transactions?.length === 0 ? (
          <p className="py-6 text-muted">{messages.money.noTransactions}</p>
        ) : null}
      </div>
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
