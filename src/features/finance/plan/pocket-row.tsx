import { Link } from '@tanstack/react-router'
import { formatDay, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { LIST_ITEM } from '@/shared/ui/list-row'
import { isPaid, type MoneyPlan, type Pocket } from './plan'
import { PocketBar } from './pocket-bar'

const NEAR_DAYS = ['Hari ini', 'Kemarin', 'Besok']

type PocketRowProps = { pocket: Pocket; plan: MoneyPlan; today: string }

function describeState(pocket: Pocket): string {
  if (pocket.available < 0) return messages.plan.over(formatNumber(-pocket.available))
  if (isPaid(pocket)) return messages.plan.paid
  if (pocket.kind === 'goal') return formatNumber(pocket.available)
  return messages.plan.left(formatNumber(pocket.available))
}

function describeDetail(pocket: Pocket, today: string): string {
  if (pocket.kind === 'goal') {
    return [
      pocket.targetAmount && messages.plan.ofTarget(formatNumber(pocket.targetAmount)),
      messages.plan.thisMonth(formatNumber(pocket.allocated)),
    ]
      .filter(Boolean)
      .join(', ')
  }
  if (!pocket.dueOn || isPaid(pocket)) return ''
  const day = formatDay(pocket.dueOn, today)
  return messages.plan.due(NEAR_DAYS.includes(day) ? day.toLowerCase() : day)
}

export function PocketRow({ pocket, plan, today }: PocketRowProps) {
  const detail = describeDetail(pocket, today)
  return (
    <li className={LIST_ITEM}>
      <Link
        to="/money/plan/$pocketId"
        params={{ pocketId: pocket.id }}
        search={{ month: plan.month }}
        className="block min-h-17 px-4 py-3 -outline-offset-3 active:bg-raised"
      >
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 break-words font-bold text-lg leading-snug">
            {pocket.name}
          </span>{' '}
          <span
            className={`shrink-0 font-bold ${pocket.available < 0 ? 'text-danger' : ''}`}
          >
            {describeState(pocket)}
          </span>
        </span>{' '}
        {detail ? <span className="block text-faint text-sm">{detail}</span> : null}
        <PocketBar pocket={pocket} />
      </Link>
    </li>
  )
}
