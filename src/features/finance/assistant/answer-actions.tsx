import { formatDate } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import type { JudgedAdvice } from './advice'
import type { AnswerSteps } from './use-answer-steps'

const text = messages.assistant

type AnswerActionsProps = { advice: JudgedAdvice; steps: AnswerSteps }

export function AnswerActions({ advice, steps }: AnswerActionsProps) {
  const { verdict, readyOn } = advice
  const mustAsk = advice.needsAgreement && !steps.isAgreed
  const buying = mustAsk
    ? { label: text.askOther(steps.otherName), onClick: steps.askOther }
    : {
        label: verdict === 'wait' || verdict === 'no' ? text.buyAnyway : text.bought,
        onClick: steps.startBuying,
      }
  const better =
    verdict === 'wait' && readyOn
      ? { label: text.remind(formatDate(readyOn)), onClick: steps.waitForIt }
      : verdict === 'no'
        ? { label: text.makeGoal, onClick: steps.makeGoal }
        : null
  return (
    <>
      {better ? (
        <Button busy={steps.busy} onClick={better.onClick}>
          {better.label}
        </Button>
      ) : null}
      <Button
        quiet={better !== null}
        className={better ? 'bg-raised' : ''}
        disabled={steps.busy}
        onClick={buying.onClick}
      >
        {buying.label}
      </Button>
    </>
  )
}
