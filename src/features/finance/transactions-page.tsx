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
import { TransactionForm } from './transaction-form'
import { dateOf } from './transaction-list'
import { TransactionRow } from './transaction-row'
import { useAccounts, useTransactions } from './use-finance'

const NEW_TRANSACTION = 'transaction-new'

export function TransactionsPage() {
  const navigate = useNavigate()
  const { overlay, open, close } = useOverlay()
  const people = usePeople()
  const { data: transactions, isError } = useTransactions()
  const { data: accounts = [] } = useAccounts()
  const today = toDateKey(new Date())
  const edited = transactions?.find(({ id }) => id === overlay)

  return (
    <>
      <MonthOverview />
      {groupByDay(transactions ?? [], dateOf).map(({ date, items }) => (
        <section key={date}>
          <h2 className="px-gutter pt-5 pb-1 font-bold text-muted">
            {formatDay(date, today)}
          </h2>
          <ul>
            {items.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                person={people.find(({ id }) => id === transaction.recorded_by)}
                accountName={
                  accounts.find(({ id }) => id === transaction.account_id)?.name
                }
                onOpen={() => open(transaction.id)}
              />
            ))}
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
          onAddAccount={() =>
            navigate({
              to: '/money/accounts',
              replace: true,
              state: { overlay: NEW_ACCOUNT },
            })
          }
        />
      </Sheet>
    </>
  )
}
