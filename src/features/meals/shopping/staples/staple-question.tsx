import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { FormMessage } from '@/shared/ui/form-message'
import { useAnswerStaple, useStaples } from './use-staples'

const text = messages.meals.staples

export function StapleQuestion() {
  const { data } = useStaples()
  const answer = useAnswerStaple()
  const title = data?.ask
  if (!title) return null
  return (
    <section className="panel mt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 break-words font-bold">{text.ask(title)}</h2>
        <span className="flex gap-2">
          <button
            type="button"
            disabled={answer.isPending}
            onClick={() => answer.mutate({ title, sign: 'still' })}
            className="pill"
          >
            {text.still}
          </button>
          <button
            type="button"
            disabled={answer.isPending}
            onClick={() => answer.mutate({ title, sign: 'out' })}
            className="pill"
          >
            {text.out}
          </button>
        </span>
      </div>
      <FormMessage
        problem={
          answer.isError
            ? `${messages.errors.notSaved}. ${describeError(answer.error)}`
            : null
        }
      />
    </section>
  )
}
