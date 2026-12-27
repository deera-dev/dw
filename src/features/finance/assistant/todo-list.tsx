import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { FormMessage } from '@/shared/ui/form-message'
import { LoadError } from '@/shared/ui/load-error'
import { SectionTitle } from '@/shared/ui/section-title'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { BuyForm } from './buy-form'
import { type BillTodo, keyOf, type Todo } from './todo'
import { TodoRow } from './todo-row'
import { useMoneyTodo } from './use-assistant'

const PAY = 'pay:'
const text = messages.assistant

type TodoListProps = { most?: number }

function isBill(todo: Todo): todo is BillTodo {
  return todo.type === 'bill'
}

export function TodoList({ most }: TodoListProps) {
  const { overlay, open, close } = useOverlay()
  const [saved, setSaved] = useState<string | null>(null)
  const [payment, setPayment] = useState(() => crypto.randomUUID())
  const { data, isError } = useMoneyTodo()
  const todos = data ?? []
  const today = toDateKey(new Date())
  const shown = todos.slice(0, most)
  const hidden = todos.length - shown.length
  const [paying, setPaying] = useState<BillTodo | null>(null)
  const isPaying = Boolean(paying && overlay === PAY + paying.pocketId)

  function pay(bill: BillTodo) {
    setPayment(crypto.randomUUID())
    setPaying(bill)
    setSaved(null)
    open(PAY + bill.pocketId)
  }

  if (isError && !data) {
    return (
      <div className="px-gutter">
        <LoadError />
      </div>
    )
  }
  if (todos.length === 0 && !saved && !isPaying) return null
  return (
    <section>
      <div className="px-gutter">
        <SectionTitle title={text.todo.title} />
        <FormMessage problem={null} success={saved} />
      </div>
      <ul>
        {shown.map((todo) => (
          <TodoRow
            key={keyOf(todo)}
            todo={todo}
            today={today}
            onPay={isBill(todo) && todo.category ? () => pay(todo) : null}
          />
        ))}
      </ul>
      {hidden > 0 ? (
        <Link
          to="/money/plan"
          className="press mx-gutter mt-1 inline-flex min-h-11 items-center px-4 font-medium text-muted"
        >
          {text.todo.more(hidden)}
        </Link>
      ) : null}
      <Sheet
        title={paying ? text.recordBill(paying.name) : ''}
        open={isPaying}
        onClose={close}
      >
        {paying?.category ? (
          <BuyForm
            key={payment}
            wish={{ name: paying.name, price: paying.amount, category: paying.category }}
            purchaseId={payment}
            onBought={setSaved}
            onClose={close}
          />
        ) : null}
      </Sheet>
    </section>
  )
}
