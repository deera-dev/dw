import { formatDate, formatMonth } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { DetailList } from '@/shared/ui/detail-list'
import { Figure } from '@/shared/ui/figure'
import { computeCycle, computePregnancy } from './calculations'

const text = messages.pregnancy

export function CycleSummary({
  lastPeriod,
  length,
}: {
  lastPeriod: string
  length: number
}) {
  const cycle = computeCycle(lastPeriod, length, toDateKey(new Date()))
  return (
    <div className="px-gutter pt-5">
      <Figure label={text.nextPeriod} value={text.daysLeft(cycle.daysUntilNextPeriod)} />
      <DetailList
        details={[
          { id: 'day', label: text.cycleDay, value: text.day(cycle.day) },
          { id: 'next', label: text.expectedOn, value: formatDate(cycle.nextPeriod) },
          {
            id: 'fertile',
            label: text.fertile,
            value: text.range(formatDate(cycle.fertileFrom), formatDate(cycle.fertileTo)),
          },
          { id: 'ovulation', label: text.ovulation, value: formatDate(cycle.ovulation) },
        ]}
      />
      <p className="pt-2 text-faint text-sm">{text.estimate}</p>
    </div>
  )
}

export function PregnancySummary({ lastPeriod }: { lastPeriod: string }) {
  const pregnancy = computePregnancy(lastPeriod, toDateKey(new Date()))
  const dueYear = formatMonth(pregnancy.dueDate).split(' ')[1]
  return (
    <div className="pt-5">
      <div className="px-gutter">
        <Figure label={text.age} value={text.weeks(pregnancy.weeks, pregnancy.days)} />
      </div>
      <div aria-hidden className="mt-2 h-10 bg-wulan-deep">
        <div
          className="h-full bg-wulan"
          style={{ width: `${pregnancy.progress * 100}%` }}
        />
      </div>
      <div className="px-gutter pt-3">
        <DetailList
          details={[
            {
              id: 'trimester',
              label: text.trimester,
              value: String(pregnancy.trimester),
            },
            {
              id: 'due',
              label: text.dueDate,
              value: `${formatDate(pregnancy.dueDate)} ${dueYear}`,
            },
            {
              id: 'left',
              label: text.timeLeft,
              value:
                pregnancy.daysUntilDue >= 0
                  ? text.daysLeft(pregnancy.daysUntilDue)
                  : text.daysPast(-pregnancy.daysUntilDue),
            },
          ]}
        />
        <p className="pt-2 text-faint text-sm">{text.estimate}</p>
      </div>
    </div>
  )
}
