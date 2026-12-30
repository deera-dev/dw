import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { usePlanFilling, useUndoMoneyPlan } from './use-money-draft'

const text = messages.plan.draft

export function FilledPlanPanel() {
  const undo = useUndoMoneyPlan()
  const filling = usePlanFilling()
  const failure = undo.error ?? filling.error
  return (
    <section className="panel mt-4">
      <h2 className="font-bold">{text.filled}</h2>
      <p className="pb-3 text-muted">{text.filledFrom}</p>
      <Button
        quiet
        className="bg-raised"
        busy={undo.isPending}
        onClick={() => undo.mutate(undefined)}
      >
        {text.undo}
      </Button>
      <Button quiet busy={filling.isPending} onClick={() => filling.mutate(false)}>
        {text.stop}
      </Button>
      <FormMessage
        problem={
          failure ? `${messages.errors.notSaved}. ${describeError(failure)}` : null
        }
      />
    </section>
  )
}
