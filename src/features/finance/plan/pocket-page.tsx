import { useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { formatDate, formatRupiah } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { Button } from '@/shared/ui/button'
import { type Detail, DetailList } from '@/shared/ui/detail-list'
import { Figure } from '@/shared/ui/figure'
import { LoadError } from '@/shared/ui/load-error'
import { PageAction } from '@/shared/ui/page-action'
import { Sheet } from '@/shared/ui/sheet'
import { TwoSides } from '@/shared/ui/two-sides'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import { CoverForm } from './cover-form'
import { type MoneyPlan, type Pocket, perDay } from './plan'
import { PocketForm } from './pocket-form'
import { PocketTransactions } from './pocket-transactions'
import { useMoneyPlan } from './use-plan'

const EDIT = 'pocket-edit'
const COVER = 'pocket-cover'

function labelOf({ kind, available }: Pocket): string {
  if (available < 0) return messages.plan.overThisMonth
  return kind === 'goal' ? messages.plan.saved : messages.plan.leftThisMonth
}

function detailsOf(pocket: Pocket): Detail[] {
  const { plan } = messages
  return [
    { id: 'allocated', label: plan.allocated, value: formatRupiah(pocket.allocated) },
    pocket.carried > 0 && {
      id: 'carried',
      label: plan.carried,
      value: formatRupiah(pocket.carried),
    },
    pocket.targetAmount && {
      id: 'target',
      label: plan.target,
      value: formatRupiah(pocket.targetAmount),
    },
    pocket.dueOn && {
      id: 'due',
      label: plan.dueDay,
      value: formatDate(pocket.dueOn),
    },
    { id: 'leftover', label: plan.leftover, value: plan.leftovers[pocket.leftover] },
    { id: 'categories', label: plan.categories, value: pocket.categories.join(', ') },
  ].filter((detail) => Boolean(detail)) as Detail[]
}

function PocketSummary({ pocket, plan }: { pocket: Pocket; plan: MoneyPlan }) {
  const people = usePeople()
  const daily =
    pocket.kind === 'spending'
      ? perDay(pocket.available, toDateKey(new Date()), plan.endsOn)
      : null
  return (
    <>
      <div className="px-gutter pb-4">
        <Figure
          label={labelOf(pocket)}
          value={formatRupiah(Math.abs(pocket.available))}
        />
        {daily ? (
          <p>{messages.plan.perDay(formatRupiah(daily), formatDate(plan.endsOn))}</p>
        ) : null}
      </div>
      {pocket.spent > 0 && !pocket.ownerId ? (
        <TwoSides people={people}>
          {(person) => (
            <p className="break-words font-extrabold text-xl">
              {formatRupiah(pocket.spentBy[person.id] ?? 0)}
            </p>
          )}
        </TwoSides>
      ) : null}
      <div className="px-gutter pt-2">
        <DetailList details={detailsOf(pocket)} />
      </div>
    </>
  )
}

export function PocketPage() {
  const navigate = useNavigate()
  const { pocketId } = useParams({ from: '/money/plan/$pocketId' })
  const { month } = useSearch({ from: '/money/plan/$pocketId' })
  const { overlay, open, close } = useOverlay()
  const { data: plan, isError } = useMoneyPlan(month)
  const pocket = plan?.pockets.find(({ id }) => id === pocketId)
  const isOver = Boolean(pocket && pocket.available < 0)

  return (
    <>
      <BackTitle
        title={pocket?.name ?? (plan ? messages.plan.pocketMissing : '')}
        to="/money/plan"
      />
      {isError ? (
        <div className="px-gutter">
          <LoadError />
        </div>
      ) : null}
      {plan && pocket ? (
        <>
          <PocketSummary pocket={pocket} plan={plan} />
          <PocketTransactions pocket={pocket} plan={plan} overlay={overlay} />
          {isOver ? (
            <div className="px-gutter pt-6">
              <Button quiet className="bg-raised" onClick={() => open(EDIT)}>
                {messages.plan.editPocket}
              </Button>
            </div>
          ) : null}
          <PageAction>
            <Button onClick={() => open(isOver ? COVER : EDIT)}>
              {isOver ? messages.actions.coverShortage : messages.plan.editPocket}
            </Button>
          </PageAction>
          <Sheet title={messages.plan.editPocket} open={overlay === EDIT} onClose={close}>
            <PocketForm
              plan={plan}
              edited={pocket}
              onClose={close}
              onRemoved={() => navigate({ to: '/money/plan', replace: true })}
            />
          </Sheet>
          <Sheet
            title={messages.plan.coverTitle(pocket.name)}
            open={overlay === COVER}
            onClose={close}
          >
            <CoverForm plan={plan} pocket={pocket} onClose={close} />
          </Sheet>
        </>
      ) : null}
    </>
  )
}
