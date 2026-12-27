import { Link } from '@tanstack/react-router'
import { describeError } from '@/shared/describe-error'
import { formatDate, formatNumber, formatRupiah } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { FormMessage } from '@/shared/ui/form-message'
import { SectionTitle } from '@/shared/ui/section-title'
import type { MoneyPlan, Pocket } from '../plan/plan'
import { useMoneyPlan, useSavePocket } from '../plan/use-plan'
import { savingFor, TRIP_CATEGORY, tripPocket } from './trip-saving'

const text = messages.assistant.trip

type Trip = { budget: number; date: string | null }

function StartSaving({ budget }: { budget: number }) {
  const savePocket = useSavePocket()
  const start = () =>
    savePocket.mutate({
      id: null,
      name: text.pocket,
      kind: 'goal',
      leftover: 'carry',
      dueDay: null,
      targetAmount: budget,
      categories: [TRIP_CATEGORY],
    })
  return (
    <div className="panel">
      <p>{text.nothing}</p>
      <button
        type="button"
        disabled={savePocket.isPending}
        onClick={start}
        className="pill mt-3 w-full"
      >
        {text.start}
      </button>
      <FormMessage
        problem={
          savePocket.isError
            ? `${messages.errors.notSaved}. ${describeError(savePocket.error)}`
            : null
        }
      />
    </div>
  )
}

function Progress({
  plan,
  pocket,
  budget,
  date,
}: Trip & { plan: MoneyPlan; pocket: Pocket }) {
  const today = toDateKey(new Date())
  const { saved, missing, perMonth } = savingFor(plan, pocket, budget, date, today)
  const isSoon = date !== null && date >= today && perMonth === null
  return (
    <Link
      to="/money/plan/$pocketId"
      params={{ pocketId: pocket.id }}
      className="press panel block active:bg-raised"
    >
      <span className="block font-medium text-muted">{text.saved(pocket.name)}</span>{' '}
      <span className="block font-extrabold text-value">{formatRupiah(saved)}</span>
      <span aria-hidden className="my-3 flex h-3 overflow-hidden rounded-full bg-raised">
        <span
          className="bg-ink"
          style={{ width: `${Math.min(saved / budget, 1) * 100}%` }}
        />
      </span>{' '}
      <span className="block">
        {missing === 0
          ? text.enough
          : [
              text.missing(formatNumber(missing)),
              perMonth && date && text.perMonth(formatNumber(perMonth), formatDate(date)),
              isSoon && text.noMonthLeft,
            ]
              .filter(Boolean)
              .join(' ')}
      </span>
    </Link>
  )
}

export function TripSaving({ budget, date }: Trip) {
  const { data: plan } = useMoneyPlan()
  if (!plan) return null
  const pocket = tripPocket(plan)
  return (
    <section>
      <div className="px-gutter">
        <SectionTitle title={text.title} />
      </div>
      {pocket ? (
        <Progress plan={plan} pocket={pocket} budget={budget} date={date} />
      ) : (
        <StartSaving budget={budget} />
      )}
    </section>
  )
}
