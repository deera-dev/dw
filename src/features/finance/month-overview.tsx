import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { DetailList } from '@/shared/ui/detail-list'
import { Figure } from '@/shared/ui/figure'
import { useFinanceOverview } from './use-finance'

export function MonthOverview() {
  const { isLoading, expenseThisMonth, leftThisMonth, totalBalance } =
    useFinanceOverview()
  const amount = (value: number) => (isLoading ? '' : formatRupiah(value))

  return (
    <div className="pt-5 pb-2">
      <div className="px-gutter">
        <Figure
          label={messages.money.spentThisMonth}
          value={amount(expenseThisMonth) || null}
        />
      </div>
      <div className="panel mt-4 py-2">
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
