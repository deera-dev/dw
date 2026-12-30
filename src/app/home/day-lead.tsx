import { Link } from '@tanstack/react-router'
import { useDayCheck } from '@/features/finance/day-check/use-day-check'
import { spentOn } from '@/features/finance/spent-on'
import { useAllTransactions } from '@/features/finance/use-finance'
import { useTodayMeals } from '@/features/meals/use-meals'
import { formatRupiah } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { type DayPart, dayPartOf, LEAD_MEAL } from './day-part'
import { menuOf } from './day-row'

const PANEL = 'press panel block active:bg-raised'
const text = messages.home

type LeadProps = { label: string; value: string; note?: string }

function Lead({ label, value, note }: LeadProps) {
  return (
    <>
      <span className="block font-medium text-muted">{label}</span>{' '}
      <span className="block break-words font-extrabold text-title tracking-tight">
        {value}
      </span>{' '}
      {note ? <span className="block pt-1 text-muted">{note}</span> : null}
    </>
  )
}

function MealLead({ part }: { part: DayPart }) {
  const { data: meals } = useTodayMeals()
  const type = LEAD_MEAL[part]
  if (!meals || !type) return null
  const menu = menuOf(meals, type)
  if (!menu && part === 'midday') return null
  return (
    <Link to="/meals" state={{ overlay: type }} className={PANEL}>
      <Lead
        label={text.leadMeals[type]}
        value={menu ?? text.noMeals}
        {...(!menu && { note: text.fillMenu })}
      />
    </Link>
  )
}

function SpentLead({ now }: { now: Date }) {
  const { data: transactions } = useAllTransactions()
  const { data: check } = useDayCheck(toDateKey(now))
  if (!transactions) return null
  const { amount, count } = spentOn(transactions, toDateKey(now))
  return (
    <Link to={check ? '/money' : '/money/missed'} className={PANEL}>
      <Lead
        label={text.spentToday}
        value={count > 0 ? formatRupiah(amount) : text.nothingSpent}
        note={check ? text.allChecked : text.anythingMissed}
      />
    </Link>
  )
}

export function DayLead({ now }: { now: Date }) {
  const part = dayPartOf(now)
  return part === 'evening' ? <SpentLead now={now} /> : <MealLead part={part} />
}
