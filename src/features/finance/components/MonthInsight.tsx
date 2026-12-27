import { View } from 'react-native'
import { formatRupiah } from '../../../shared/lib/format'
import { messages } from '../../../shared/messages'
import DetailRow from '../../../shared/ui/DetailRow'
import type { FinanceInsight } from '../lib/insights'

function describeChange(percent: number): string {
  const rounded = Math.round(Math.abs(percent))
  return percent >= 0 ? messages.money.up(rounded) : messages.money.down(rounded)
}

export default function MonthInsight({ insight }: { insight: FinanceInsight }) {
  const { pctChangeExpense, topCategoryThisMonth, fastestRisingCategory } = insight

  return (
    <View className="pt-3">
      {pctChangeExpense !== null ? (
        <DetailRow
          label={messages.money.comparedToLastMonth}
          value={describeChange(pctChangeExpense)}
        />
      ) : null}
      {topCategoryThisMonth ? (
        <DetailRow
          label={messages.money.topCategory}
          value={`${topCategoryThisMonth.category}, ${formatRupiah(topCategoryThisMonth.total)}`}
        />
      ) : null}
      {fastestRisingCategory ? (
        <DetailRow
          label={messages.money.fastestRising}
          value={`${fastestRisingCategory.category}, ${Math.round(fastestRisingCategory.pctChange)}%`}
        />
      ) : null}
      {insight.projectedEndBalance !== null ? (
        <DetailRow
          label={messages.money.expectedBalance}
          value={formatRupiah(insight.projectedEndBalance)}
        />
      ) : null}
    </View>
  )
}
