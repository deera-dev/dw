import { Link } from '@tanstack/react-router'
import { useCurrentBalance, useCurrentMonthExpense } from '@/features/finance/use-finance'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Figure } from '@/shared/ui/figure'
import { LoadError } from '@/shared/ui/load-error'
import { SpendingTrend } from './spending-trend'

export function MoneyPanel() {
  const balance = useCurrentBalance()
  const expense = useCurrentMonthExpense()
  const spent = expense.data?.total_pengeluaran_bulan_ini ?? 0

  return (
    <section aria-label={messages.tabs.money} className="mt-3 px-gutter">
      <Link
        to="/money"
        className="press block rounded-panel bg-card p-4 active:bg-raised"
      >
        <Figure
          label={messages.home.balance}
          value={balance.data ? formatRupiah(balance.data.balance ?? 0) : null}
        />
        <p className="min-h-6">
          {expense.data ? (
            <>
              {messages.home.spentThisMonth}{' '}
              <span className="font-bold">{formatRupiah(spent)}</span>
            </>
          ) : null}
        </p>
        <SpendingTrend />
      </Link>
      {balance.isError || expense.isError ? <LoadError /> : null}
    </section>
  )
}
