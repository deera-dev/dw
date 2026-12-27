import { useNavigate } from '@tanstack/react-router'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { PageAction } from '@/shared/ui/page-action'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { describeBudget, describeDate, describeTimeLeft } from './describe-plan'
import { PlanForm } from './plan-form'
import { orderPlans, quietDays } from './plan-order'
import { usePlans } from './use-travel'

const NEW_PLAN = 'plan-new'
const text = messages.travel

export function PlansPage() {
  const navigate = useNavigate()
  const { overlay, open, close } = useOverlay()
  const { data: plans, isError } = usePlans()
  const today = toDateKey(new Date())
  const quiet = plans ? quietDays(plans, today) : null

  return (
    <>
      <div className="px-gutter py-4">
        {isError ? <LoadError /> : null}
        {plans?.length === 0 ? <p className="text-muted">{text.noPlans}</p> : null}
        {quiet ? <p>{text.quietFor(quiet)}</p> : null}
      </div>
      <ul>
        {orderPlans(plans ?? []).map((plan) => (
          <ListRow
            key={plan.id}
            title={plan.destination}
            detail={
              plan.budget === null
                ? describeDate(plan)
                : `${describeDate(plan)}, ${describeBudget(plan)}`
            }
            value={
              describeTimeLeft(plan, today) ??
              text.statuses[plan.status as keyof typeof text.statuses]
            }
            onOpen={() =>
              navigate({ to: '/travel/$planId', params: { planId: plan.id } })
            }
          />
        ))}
      </ul>
      {plans || isError ? null : <LoadingRows />}
      <PageAction>
        <Button onClick={() => open(NEW_PLAN)}>{text.addPlan}</Button>
      </PageAction>
      <Sheet title={text.newPlan} open={overlay === NEW_PLAN} onClose={close}>
        <PlanForm onClose={close} />
      </Sheet>
    </>
  )
}
