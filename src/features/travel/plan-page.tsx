import { useNavigate, useParams } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Checklist } from '@/shared/checklist/checklist'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { Button } from '@/shared/ui/button'
import { DetailList } from '@/shared/ui/detail-list'
import { FormMessage } from '@/shared/ui/form-message'
import { LoadError } from '@/shared/ui/load-error'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import type { Plan } from './api'
import { describeBudget, describeDate } from './describe-plan'
import { FinishForm } from './finish-form'
import { PlanForm } from './plan-form'
import {
  usePlans,
  useReopenPlan,
  useTravelItemActions,
  useTravelItems,
} from './use-travel'

const EDIT = 'plan-edit'
const FINISH = 'plan-finish'
const text = messages.travel

function PlanStatus({ plan, onFinish }: { plan: Plan; onFinish: () => void }) {
  const reopenPlan = useReopenPlan()
  const isPlanned = plan.status === 'rencana'

  return (
    <div className="flex flex-col gap-2 pt-3">
      {isPlanned ? (
        <Button onClick={onFinish}>{text.finish}</Button>
      ) : (
        <p className="text-muted">
          {plan.expense_transaction_id ? text.recordedAsExpense : null}
        </p>
      )}
      <Button
        quiet
        className="bg-raised"
        busy={reopenPlan.isPending}
        onClick={() =>
          reopenPlan.mutate({ plan, status: isPlanned ? 'batal' : 'rencana' })
        }
      >
        {isPlanned ? text.callOff : text.planAgain}
      </Button>
      <FormMessage
        problem={
          reopenPlan.isError
            ? `${messages.errors.notSaved}. ${describeError(reopenPlan.error)}`
            : null
        }
      />
    </div>
  )
}

type PlanPageProps = { renderSaving: (plan: Plan) => ReactNode }

export function PlanPage({ renderSaving }: PlanPageProps) {
  const navigate = useNavigate()
  const { planId } = useParams({ from: '/travel/$planId' })
  const { overlay, open, close } = useOverlay()
  const { data: plans, isError } = usePlans()
  const { data: items } = useTravelItems(planId)
  const itemActions = useTravelItemActions(planId)
  const plan = plans?.find(({ id }) => id === planId)

  return (
    <div className="pb-8">
      <BackTitle
        title={plan?.destination ?? (plans ? text.planMissing : '')}
        to="/travel"
      />
      {isError ? (
        <div className="px-gutter">
          <LoadError />
        </div>
      ) : null}
      {plan ? (
        <>
          <div className="panel">
            <DetailList
              details={[
                {
                  id: 'status',
                  label: text.status,
                  value: text.statuses[plan.status as keyof typeof text.statuses],
                },
                { id: 'date', label: text.when, value: describeDate(plan) },
                { id: 'budget', label: text.money, value: describeBudget(plan) },
              ]}
            />
            <button type="button" onClick={() => open(EDIT)} className="pill mt-2 w-full">
              {text.editPlan}
            </button>
            <PlanStatus plan={plan} onFinish={() => open(FINISH)} />
          </div>
          {plan.status === 'rencana' ? renderSaving(plan) : null}
          <Checklist
            title={text.preparation}
            items={items}
            commonItems={text.commonItems}
            actions={itemActions}
          />
          <Sheet title={text.editPlan} open={overlay === EDIT} onClose={close}>
            <PlanForm
              plan={plan}
              onClose={close}
              onRemoved={() => navigate({ to: '/travel', replace: true })}
            />
          </Sheet>
          <Sheet title={text.finish} open={overlay === FINISH} onClose={close}>
            <FinishForm plan={plan} onClose={close} />
          </Sheet>
        </>
      ) : null}
    </div>
  )
}
