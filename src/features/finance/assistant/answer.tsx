import { Link } from '@tanstack/react-router'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { DetailList } from '@/shared/ui/detail-list'
import { Figure } from '@/shared/ui/figure'
import { FormMessage } from '@/shared/ui/form-message'
import { Sheet } from '@/shared/ui/sheet'
import { type Advice, hasPlan, type Wish } from './advice'
import { AnswerActions } from './answer-actions'
import { BuyForm } from './buy-form'
import { describeMath, describeReasons, describeVerdict } from './describe-advice'
import { RoomBar } from './room-bar'
import { useAnswerSteps } from './use-answer-steps'

type AnswerProps = {
  wish: Wish
  advice: Advice
  purchaseId: string | undefined
  onEdit: () => void
  onAskAnother: () => void
}

const text = messages.assistant

export function Answer({ wish, advice, purchaseId, onEdit, onAskAnother }: AnswerProps) {
  const steps = useAnswerSteps(wish, advice, purchaseId)
  if (!hasPlan(advice)) {
    return (
      <div className="px-gutter pb-8">
        <Figure label={formatRupiah(wish.price)} value={text.unknown} />
        <p className="py-3">{text.noPlan}</p>
        <Link
          to="/money/plan"
          className="press flex min-h-15 items-center justify-center rounded-full bg-action font-bold text-lg text-on-action"
        >
          {text.openPlan}
        </Link>
      </div>
    )
  }
  const place = advice.pocketName ?? messages.plan.unassigned
  return (
    <div className="pb-8">
      <div className="px-gutter pb-4">
        <Figure
          label={text.from(formatRupiah(wish.price), place)}
          value={describeVerdict(advice)}
        />
      </div>
      <RoomBar advice={advice} />
      <div className="flex flex-col gap-2 px-gutter pt-4">
        {describeReasons(advice).map((reason) => (
          <p key={reason}>{reason}</p>
        ))}
        {advice.needsAgreement && !steps.done ? <p>{text.limitNote}</p> : null}
        <details className="mt-2 rounded-panel bg-card px-4">
          <summary className="flex min-h-12 cursor-pointer items-center font-bold">
            {text.math}
          </summary>
          <DetailList details={describeMath(advice)} />
        </details>
      </div>
      <div className="flex flex-col gap-2 px-gutter pt-5">
        <FormMessage problem={steps.problem} success={steps.done} />
        {steps.done ? (
          <>
            {steps.undo ? (
              <Button quiet className="bg-raised" busy={steps.busy} onClick={steps.undo}>
                {messages.capture.undo}
              </Button>
            ) : null}
            <Button onClick={onAskAnother}>{text.askAnother}</Button>
          </>
        ) : (
          <>
            <AnswerActions advice={advice} steps={steps} />
            <Button quiet onClick={onEdit}>
              {messages.actions.edit}
            </Button>
          </>
        )}
      </div>
      <Sheet title={text.record} open={steps.isBuying} onClose={steps.closeBuying}>
        <BuyForm
          wish={wish}
          advice={advice}
          purchaseId={steps.purchaseId}
          onBought={steps.finishBuying}
          onClose={steps.closeBuying}
        />
      </Sheet>
    </div>
  )
}
