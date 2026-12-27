import { monthlySpending } from '@/features/finance/monthly-spending'
import { useMonthlySummary } from '@/features/finance/use-finance'
import { formatShortAmount, formatShortMonth } from '@/shared/format'
import { messages } from '@/shared/messages'
import { SectionTitle } from '@/shared/ui/section-title'

const BAR_AREA_REM = 6

export function SpendingTrend() {
  const { data: summary } = useMonthlySummary()
  if (!summary) return null

  const months = monthlySpending(summary, 6)
  const highest = Math.max(...months.map((month) => month.total), 1)

  return (
    <section>
      <SectionTitle title={messages.home.spending} />
      {months.length === 0 ? (
        <p className="text-muted">{messages.home.noSpending}</p>
      ) : (
        <ol className="flex items-end gap-1.5">
          {months.map(({ month, total }, index) => {
            const isLatest = index === months.length - 1
            return (
              <li key={month} className="flex-1 text-center text-sm">
                <span className="text-muted">{formatShortAmount(total)}</span>
                <span
                  aria-hidden
                  className={`my-1 block min-h-0.5 ${isLatest ? 'bg-ink' : 'bg-line'}`}
                  style={{ height: `${(total / highest) * BAR_AREA_REM}rem` }}
                />
                <span className={isLatest ? 'font-bold' : 'text-faint'}>
                  {formatShortMonth(month)}
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
