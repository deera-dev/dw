import type { Tables } from '@/lib/database.types'
import { formatMonth, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { DetailList } from '@/shared/ui/detail-list'
import { LoadError } from '@/shared/ui/load-error'
import { SectionTitle } from '@/shared/ui/section-title'
import { computeFinanceInsight } from './insights'
import { MonthInsight } from './month-insight'
import { SignedAmount } from './signed-amount'
import {
  useCurrentBalance,
  useCurrentMonthExpense,
  useMonthlySummary,
} from './use-finance'

type SummaryRow = Tables<'v_monthly_summary'>

function totalOf(rows: SummaryRow[]): number {
  return rows.reduce((sum, row) => sum + (row.total ?? 0), 0)
}

function MonthSection({ month, rows }: { month: string; rows: SummaryRow[] }) {
  const income = rows.filter((row) => row.type === 'pemasukan')
  const expense = rows.filter((row) => row.type === 'pengeluaran')

  return (
    <section>
      <div className="px-gutter">
        <SectionTitle title={formatMonth(month)} />
      </div>
      <div className="panel py-2">
        <DetailList
          details={[
            {
              id: 'income',
              label: messages.money.income,
              value: <SignedAmount direction="in" amount={totalOf(income)} hasCurrency />,
            },
            {
              id: 'expense',
              label: messages.money.expense,
              value: (
                <SignedAmount direction="out" amount={totalOf(expense)} hasCurrency />
              ),
            },
          ]}
        />
        {expense.length > 0 ? (
          <div className="mt-1 border-line border-t pt-1">
            <DetailList
              details={expense.map((row) => ({
                id: row.category ?? '',
                label: `${row.category} (${row.jumlah_transaksi}x)`,
                value: formatRupiah(row.total ?? 0),
              }))}
            />
          </div>
        ) : null}
      </div>
    </section>
  )
}

export function SummaryPage() {
  const { data: summary, isError } = useMonthlySummary()
  const { data: balance } = useCurrentBalance()
  const { data: expense } = useCurrentMonthExpense()
  const months = [...new Set(summary?.map((row) => row.month ?? ''))].filter(Boolean)

  return (
    <div className="pt-4 pb-8">
      {isError ? (
        <div className="px-gutter">
          <LoadError />
        </div>
      ) : null}
      {summary && months.length === 0 ? (
        <p className="px-gutter text-muted">{messages.money.noSummary}</p>
      ) : null}
      {summary && months.length > 0 ? (
        <MonthInsight
          insight={computeFinanceInsight({
            summary,
            currentBalance: balance?.balance ?? null,
            currentMonthExpense: expense?.total_pengeluaran_bulan_ini ?? null,
          })}
        />
      ) : null}
      {months.map((month) => (
        <MonthSection
          key={month}
          month={month}
          rows={summary?.filter((row) => row.month === month) ?? []}
        />
      ))}
    </div>
  )
}
