import { describeError } from '@/shared/describe-error'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Figure } from '@/shared/ui/figure'
import { FormMessage } from '@/shared/ui/form-message'
import { hasPlan } from '../assistant/advice'
import { describeReasons, describeVerdict } from '../assistant/describe-advice'
import type { PurchaseTodo } from '../assistant/todo'
import { useAdvice, useAnswerPurchase } from '../assistant/use-assistant'

const text = messages.assistant

export function PurchaseQuestion({ todo }: { todo: PurchaseTodo }) {
  const { purchaseId, name, amount, category } = todo
  const { data: advice } = useAdvice({ name, price: amount, category })
  const answerPurchase = useAnswerPurchase()
  const answer = (agreed: boolean) => answerPurchase.mutate({ id: purchaseId, agreed })

  return (
    <div className="flex flex-col gap-3">
      <Figure label={name} value={formatRupiah(amount)} />
      {advice && hasPlan(advice) ? (
        <>
          <p className="font-bold">{describeVerdict(advice)}</p>
          {describeReasons(advice).map((reason) => (
            <p key={reason}>{reason}</p>
          ))}
        </>
      ) : null}
      <FormMessage
        problem={
          answerPurchase.isError
            ? `${messages.errors.notSaved}. ${describeError(answerPurchase.error)}`
            : null
        }
      />
      <Button busy={answerPurchase.isPending} onClick={() => answer(true)}>
        {text.todo.agree}
      </Button>
      <Button
        quiet
        className="bg-raised"
        disabled={answerPurchase.isPending}
        onClick={() => answer(false)}
      >
        {text.todo.notYet}
      </Button>
    </div>
  )
}
