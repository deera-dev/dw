import { Link, type LinkProps } from '@tanstack/react-router'
import { useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { FormMessage } from '@/shared/ui/form-message'
import { DIVIDE } from '../plan/plan-sheets'
import { describeTodo } from './describe-todo'
import type { PurchaseTodo, Todo } from './todo'
import { useAnswerPurchase } from './use-assistant'

const text = messages.assistant.todo
const ACTION = 'press min-h-11 shrink-0 rounded-control bg-raised px-4 font-bold'

function targetOf(todo: Todo): Pick<LinkProps, 'to' | 'params' | 'search' | 'state'> {
  if (todo.type === 'divide') return { to: '/money/plan', state: { overlay: DIVIDE } }
  if (todo.type === 'review') return { to: '/money/review' }
  if ('purchaseId' in todo) {
    return {
      to: '/money/ask',
      search: {
        name: todo.name,
        price: todo.amount,
        category: todo.category,
        purchase: todo.purchaseId,
      },
    }
  }
  return { to: '/money/plan/$pocketId', params: { pocketId: todo.pocketId } }
}

function Agreement({ todo }: { todo: PurchaseTodo }) {
  const [problem, setProblem] = useState<string | null>(null)
  const answerPurchase = useAnswerPurchase()

  async function answer(agreed: boolean) {
    setProblem(null)
    try {
      await answerPurchase.mutateAsync({ id: todo.purchaseId, agreed })
    } catch (error) {
      setProblem(`${messages.errors.notSaved}. ${describeError(error)}`)
    }
  }

  return (
    <div className="px-gutter pb-2">
      <div className="flex flex-wrap gap-2">
        {[true, false].map((agreed) => (
          <button
            key={String(agreed)}
            type="button"
            disabled={answerPurchase.isPending}
            onClick={() => answer(agreed)}
            className={ACTION}
          >
            {agreed ? text.agree : text.notYet}
          </button>
        ))}
      </div>
      <FormMessage problem={problem} />
    </div>
  )
}

type TodoRowProps = { todo: Todo; today: string; onPay: (() => void) | null }

export function TodoRow({ todo, today, onPay }: TodoRowProps) {
  const { title, detail } = describeTodo(todo, today)
  return (
    <li>
      <div className="flex items-center gap-3 pr-gutter">
        <Link
          {...targetOf(todo)}
          className="flex min-h-15 min-w-0 flex-1 flex-col justify-center py-2.5 pl-gutter -outline-offset-3 active:bg-raised"
        >
          <span className="break-words font-bold">{title}</span>{' '}
          <span className="break-words text-faint text-sm">{detail}</span>
        </Link>
        {onPay ? (
          <button type="button" onClick={onPay} className={ACTION}>
            {text.paid}
          </button>
        ) : null}
      </div>
      {todo.type === 'asking' ? <Agreement todo={todo} /> : null}
    </li>
  )
}
