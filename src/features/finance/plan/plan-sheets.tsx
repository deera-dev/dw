import { formatMonth } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Sheet } from '@/shared/ui/sheet'
import { AllocationForm } from './allocation-form'
import { AssignForm } from './assign-form'
import type { MoneyPlan } from './plan'
import { PlanStartForm } from './plan-start-form'
import { PocketForm } from './pocket-form'

export const NEW_POCKET = 'pocket-new'
export const DIVIDE = 'plan-divide'
export const START = 'plan-start'
export const ASSIGN = 'assign:'

type PlanSheetsProps = {
  plan: MoneyPlan | null
  overlay: string | null
  onClose: () => void
}

export function PlanSheets({ plan, overlay, onClose }: PlanSheetsProps) {
  const category = overlay?.startsWith(ASSIGN) ? overlay.slice(ASSIGN.length) : null
  const needsStart = !plan && overlay === NEW_POCKET
  return (
    <>
      <Sheet
        title={messages.plan.setup}
        open={overlay === START || needsStart}
        onClose={onClose}
      >
        <PlanStartForm plan={plan} onClose={onClose} />
      </Sheet>
      {plan ? (
        <>
          <Sheet
            title={messages.plan.newPocket}
            open={overlay === NEW_POCKET}
            onClose={onClose}
          >
            <PocketForm plan={plan} edited={undefined} onClose={onClose} />
          </Sheet>
          <Sheet
            title={messages.plan.divide(formatMonth(plan.month))}
            open={overlay === DIVIDE}
            onClose={onClose}
          >
            <AllocationForm plan={plan} onClose={onClose} />
          </Sheet>
          <Sheet
            title={messages.plan.choosePocket(category ?? '')}
            open={category !== null}
            onClose={onClose}
          >
            <AssignForm plan={plan} category={category ?? ''} onClose={onClose} />
          </Sheet>
        </>
      ) : null}
    </>
  )
}
