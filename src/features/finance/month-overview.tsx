import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { personFill } from '@/shared/person-classes'
import { DetailList } from '@/shared/ui/detail-list'
import { Figure } from '@/shared/ui/figure'
import { usePeople } from '@/shared/use-people'
import { spentThisMonthBy } from './transaction-list'
import { useAllTransactions, useFinanceOverview } from './use-finance'

export function MonthOverview() {
  const people = usePeople()
  const { data: transactions = [] } = useAllTransactions()
  const { isLoading, expenseThisMonth, leftThisMonth, totalBalance } =
    useFinanceOverview()
  const now = new Date()
  const shares = people.map((person) => ({
    person,
    spent: spentThisMonthBy(transactions, person.id, now),
  }))
  const amount = (value: number) => (isLoading ? '' : formatRupiah(value))

  return (
    <div className="pt-5 pb-2">
      <div className="px-gutter">
        <Figure
          label={messages.money.spentThisMonth}
          value={amount(expenseThisMonth) || null}
        />
      </div>
      <dl className="mt-3 flex justify-between px-gutter">
        {shares.map(({ person, spent }) => (
          <div key={person.id} className="last:text-right">
            <dt className="text-muted">{person.name}</dt>
            <dd className="font-bold">{amount(spent)}</dd>
          </div>
        ))}
      </dl>
      <div aria-hidden className="mt-2 flex h-10 bg-raised">
        {shares.map(({ person, spent }) => (
          <span
            key={person.id}
            className={personFill[person.key]}
            style={{ flex: `${spent} 1 0%` }}
          />
        ))}
      </div>
      <div className="mt-3 px-gutter">
        <DetailList
          details={[
            {
              id: 'left',
              label: messages.money.leftThisMonth,
              value: amount(leftThisMonth),
            },
            {
              id: 'all',
              label: messages.money.allAccounts,
              value: amount(totalBalance),
            },
          ]}
        />
      </div>
    </div>
  )
}
