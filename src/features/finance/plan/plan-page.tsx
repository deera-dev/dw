import { useNavigate, useSearch } from '@tanstack/react-router'
import { formatDate, formatMonth, formatNumber, formatRupiah } from '@/shared/format'
import { addMonths, toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Figure } from '@/shared/ui/figure'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { PageAction } from '@/shared/ui/page-action'
import { PeriodNav } from '@/shared/ui/period-nav'
import { useOverlay } from '@/shared/use-overlay'
import { LimitsRow } from '../assistant/limits-row'
import { OpenPurchases } from '../assistant/open-purchases'
import { TodoList } from '../assistant/todo-list'
import { NOT_CHOSEN } from '../use-category-suggestions'
import type { PlanAutomation } from './draft/api'
import { DraftPanel } from './draft/draft-panel'
import { FilledPlanPanel } from './draft/filled-plan-panel'
import { usePlanAutomation } from './draft/use-money-draft'
import { groupPockets, includesDay, type MoneyPlan } from './plan'
import { ASSIGN, DIVIDE, NEW_POCKET, PlanSheets, START } from './plan-sheets'
import { PocketRow } from './pocket-row'
import { useMoneyPlan } from './use-plan'

const HEADING = 'px-gutter pt-6 pb-2 font-bold text-muted'

function PlanSummary({ plan }: { plan: MoneyPlan }) {
  return (
    <div className="px-gutter pt-2 pb-1">
      <Figure label={messages.plan.unassigned} value={formatRupiah(plan.unassigned)} />
      {plan.unassigned < 0 ? (
        <p className="text-danger">{messages.plan.dividedTooMuch}</p>
      ) : null}
      {plan.monthStartDay > 1 ? (
        <p className="text-muted">
          {messages.plan.until(formatDate(plan.startsOn), formatDate(plan.endsOn))}
        </p>
      ) : null}
    </div>
  )
}

function PocketLists({
  plan,
  onAssign,
}: {
  plan: MoneyPlan
  onAssign: (category: string) => void
}) {
  const today = toDateKey(new Date())
  return (
    <>
      {groupPockets(plan.pockets).map(({ kind, pockets }) => (
        <section key={kind}>
          <h2 className={HEADING}>{messages.plan.groups[kind]}</h2>
          <ul>
            {pockets.map((pocket) => (
              <PocketRow key={pocket.id} pocket={pocket} plan={plan} today={today} />
            ))}
          </ul>
        </section>
      ))}
      {plan.pockets.length > 0 && plan.unsorted.length > 0 ? (
        <section>
          <h2 className={HEADING}>{messages.plan.unsorted}</h2>
          <ul>
            {plan.unsorted.map(({ category, amount }) => (
              <ListRow
                key={category}
                title={category}
                value={formatNumber(amount)}
                onOpen={() => onAssign(category)}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}

function describeStart(automation: PlanAutomation | undefined): string {
  if (automation?.status === 'waiting' && automation.readyOn) {
    return messages.plan.draft.waiting(formatDate(automation.readyOn))
  }
  return automation?.status === 'needs_balance' && automation.withoutBalance.length > 0
    ? messages.plan.draft.needsBalance(automation.withoutBalance.join(', '))
    : messages.plan.noPockets
}

export function PlanPage() {
  const navigate = useNavigate()
  const { month } = useSearch({ from: '/money/plan' })
  const { overlay, open, close } = useOverlay()
  const { data: plan, isError } = useMoneyPlan(month)
  const { data: automation } = usePlanAutomation()
  const hasPockets = Boolean(plan && plan.pockets.length > 0)
  const isNow = Boolean(plan && includesDay(plan, toDateKey(new Date())))
  const draft =
    automation && 'pockets' in automation && (isNow || plan === null) ? automation : null
  const canAsk = Boolean(isNow && plan?.isAllocated && hasPockets)

  function moveMonth(step: number) {
    if (!plan) return
    const next = addMonths(plan.month, step)
    if (next < plan.firstMonth) return
    navigate({ to: '/money/plan', search: { month: next }, replace: true })
  }

  function assign(category: string) {
    if (category === NOT_CHOSEN) navigate({ to: '/money/review' })
    else open(ASSIGN + category)
  }

  return (
    <>
      {isError ? (
        <div className="px-gutter pt-3">
          <LoadError />
        </div>
      ) : null}
      {plan ? (
        <>
          <PeriodNav
            label={formatMonth(plan.month)}
            previous={messages.calendar.previousMonth}
            next={messages.calendar.nextMonth}
            onMove={moveMonth}
          />
          <PlanSummary plan={plan} />
          {draft ? <DraftPanel draft={draft} /> : null}
          {isNow && automation?.filledAt ? <FilledPlanPanel /> : null}
          {isNow ? <TodoList /> : null}
          <PocketLists plan={plan} onAssign={assign} />
          {isNow ? <OpenPurchases /> : null}
          {canAsk ? <LimitsRow /> : null}
          {hasPockets ? null : (
            <p className="px-gutter py-3 text-muted">{messages.plan.noPockets}</p>
          )}
          <div className="flex flex-wrap gap-2 px-gutter pt-6 pb-4">
            {canAsk || (draft && hasPockets) ? (
              <button type="button" className="pill" onClick={() => open(DIVIDE)}>
                {draft ? messages.plan.draft.self : messages.actions.divideMoney}
              </button>
            ) : null}
            {isNow ? (
              <button type="button" className="pill" onClick={() => open(START)}>
                {messages.plan.setup}
              </button>
            ) : null}
            {hasPockets || draft ? (
              <button type="button" className="pill" onClick={() => open(NEW_POCKET)}>
                {messages.actions.addPocket}
              </button>
            ) : null}
          </div>
          {draft ? null : (
            <PageAction>
              {canAsk ? (
                <Button onClick={() => navigate({ to: '/money/ask' })}>
                  {messages.assistant.title}
                </Button>
              ) : (
                <Button onClick={() => open(hasPockets ? DIVIDE : NEW_POCKET)}>
                  {hasPockets ? messages.actions.divideMoney : messages.actions.addPocket}
                </Button>
              )}
            </PageAction>
          )}
        </>
      ) : null}
      {plan === null && draft ? (
        <>
          <DraftPanel draft={draft} />
          <div className="px-gutter pt-6 pb-4">
            <button type="button" className="pill" onClick={() => open(START)}>
              {messages.plan.draft.self}
            </button>
          </div>
        </>
      ) : null}
      {plan === null && !draft ? (
        <>
          <p className="px-gutter py-6 text-muted">{describeStart(automation)}</p>
          <PageAction>
            <Button onClick={() => open(START)}>{messages.actions.startPlan}</Button>
          </PageAction>
        </>
      ) : null}
      {plan === undefined ? null : (
        <PlanSheets plan={plan} overlay={overlay} onClose={close} />
      )}
    </>
  )
}
