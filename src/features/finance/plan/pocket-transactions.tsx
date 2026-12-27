import { useNavigate } from '@tanstack/react-router'
import { formatDay } from '@/shared/format'
import { groupByDay } from '@/shared/group-by-day'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import { NEW_ACCOUNT } from '../accounts-page'
import { TransactionForm } from '../transaction-form'
import { dateOf } from '../transaction-list'
import { TransactionRow } from '../transaction-row'
import { useAccounts, useAllTransactions } from '../use-finance'
import { belongsTo, includesDay, type MoneyPlan, type Pocket } from './plan'

type PocketTransactionsProps = {
  pocket: Pocket
  plan: MoneyPlan
  overlay: string | null
}

export function PocketTransactions({ pocket, plan, overlay }: PocketTransactionsProps) {
  const navigate = useNavigate()
  const { open, close } = useOverlay()
  const people = usePeople()
  const { data: transactions = [] } = useAllTransactions()
  const { data: accounts = [] } = useAccounts()
  const today = toDateKey(new Date())
  const own = transactions.filter(
    (transaction) =>
      includesDay(plan, dateOf(transaction)) &&
      belongsTo(transaction, pocket, plan.pockets),
  )
  const edited = own.find(({ id }) => id === overlay)

  return (
    <>
      {groupByDay(own, dateOf).map(({ date, items }) => (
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
      <Sheet
        title={messages.money.editTransaction}
        open={Boolean(edited)}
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
