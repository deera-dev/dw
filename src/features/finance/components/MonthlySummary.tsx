import { ScrollView, View } from 'react-native'
import { formatMonth, formatRupiah } from '../../../shared/lib/format'
import { messages } from '../../../shared/messages'
import type { Tables } from '../../../shared/types/database'
import DetailRow from '../../../shared/ui/DetailRow'
import SectionTitle from '../../../shared/ui/SectionTitle'
import { Text } from '../../../shared/ui/Text'
import {
  useCurrentBalance,
  useCurrentMonthExpense,
  useMonthlySummary,
} from '../hooks/useFinance'
import { computeFinanceInsight } from '../lib/insights'
import MonthInsight from './MonthInsight'

type SummaryRow = Tables<'v_monthly_summary'>

function totalOf(rows: SummaryRow[]): number {
  return rows.reduce((sum, row) => sum + (row.total ?? 0), 0)
}

function MonthSection({ month, rows }: { month: string; rows: SummaryRow[] }) {
  const income = rows.filter((row) => row.type === 'pemasukan')
  const expense = rows.filter((row) => row.type === 'pengeluaran')

  return (
    <View>
      <SectionTitle title={formatMonth(month)} />
      <DetailRow label={messages.money.income} value={formatRupiah(totalOf(income))} />
      <DetailRow label={messages.money.expense} value={formatRupiah(totalOf(expense))} />
      <View className="mt-1 border-t border-line pt-1">
        {expense.map((row) => (
          <DetailRow
            key={row.category}
            label={`${row.category} (${row.jumlah_transaksi}x)`}
            value={formatRupiah(row.total ?? 0)}
          />
        ))}
      </View>
    </View>
  )
}

export default function MonthlySummary() {
  const { data: summary, isError } = useMonthlySummary()
  const { data: balance } = useCurrentBalance()
  const { data: expense } = useCurrentMonthExpense()

  if (isError) {
    return <Text className="px-5 py-6 text-muted">{messages.errors.notLoaded}</Text>
  }
  if (!summary) return null

  const months = [...new Set(summary.map((row) => row.month ?? ''))].filter(Boolean)
  const insight = computeFinanceInsight({
    summary,
    currentBalance: balance?.balance ?? null,
    currentMonthExpense: expense?.total_pengeluaran_bulan_ini ?? null,
  })

  return (
    <ScrollView className="flex-1" contentContainerClassName="px-5 pb-8">
      {months.length === 0 ? (
        <Text className="py-6 text-muted">{messages.money.noSummary}</Text>
      ) : (
        <MonthInsight insight={insight} />
      )}
      {months.map((month) => (
        <MonthSection
          key={month}
          month={month}
          rows={summary.filter((row) => row.month === month)}
        />
      ))}
    </ScrollView>
  )
}
