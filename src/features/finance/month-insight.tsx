import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { type Detail, DetailList } from '@/shared/ui/detail-list'
import type { FinanceInsight } from './insights'

function describeChange(percent: number): string {
  const rounded = Math.round(Math.abs(percent))
  return percent >= 0 ? messages.money.up(rounded) : messages.money.down(rounded)
}

function describeInsight(insight: FinanceInsight): Detail[] {
  const { pctChangeExpense, topCategoryThisMonth, fastestRisingCategory } = insight
  const details: Detail[] = []
  if (pctChangeExpense !== null) {
    details.push({
      id: 'change',
      label: messages.money.comparedToLastMonth,
      value: describeChange(pctChangeExpense),
    })
  }
  if (topCategoryThisMonth) {
    details.push({
      id: 'top',
      label: messages.money.topCategory,
      value: `${topCategoryThisMonth.category}, ${formatRupiah(topCategoryThisMonth.total)}`,
    })
  }
  if (fastestRisingCategory) {
    details.push({
      id: 'rising',
      label: messages.money.fastestRising,
      value: `${fastestRisingCategory.category}, ${Math.round(fastestRisingCategory.pctChange)}%`,
    })
  }
  if (insight.projectedEndBalance !== null) {
    details.push({
      id: 'expected',
      label: messages.money.expectedBalance,
      value: formatRupiah(insight.projectedEndBalance),
    })
  }
  return details
}

export function MonthInsight({ insight }: { insight: FinanceInsight }) {
  const details = describeInsight(insight)
  if (details.length === 0) return null
  return (
    <div className="panel py-2">
      <DetailList details={details} />
    </div>
  )
}
