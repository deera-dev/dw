import { formatDate, formatDay, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { BillTodo, Todo } from './todo'

const text = messages.assistant.todo
const NEAR_DAYS = ['Hari ini', 'Besok']

export type TodoText = { title: string; detail: string }

function describeDue({ dueOn, hasMoney }: BillTodo, today: string): string {
  const day = formatDay(dueOn, today)
  const spoken = NEAR_DAYS.includes(day) ? day.toLowerCase() : day
  const due = dueOn < today ? text.wasDue(formatDate(dueOn)) : text.due(spoken)
  return `${due}, ${hasMoney ? text.hasMoney : text.noMoney}`
}

export function describeTodo(todo: Todo, today: string): TodoText {
  switch (todo.type) {
    case 'bill':
      return {
        title: text.bill(todo.name, formatNumber(todo.amount)),
        detail: describeDue(todo, today),
      }
    case 'asking':
      return {
        title: text.asking(todo.name, formatNumber(todo.amount)),
        detail: todo.category,
      }
    case 'agreed':
      return { title: text.agreed(todo.name), detail: formatNumber(todo.amount) }
    case 'ready':
      return { title: text.ready(todo.name), detail: formatNumber(todo.amount) }
    case 'divide':
      return { title: text.divide, detail: formatNumber(todo.amount) }
    case 'over':
      return {
        title: text.over(todo.name, formatNumber(todo.amount)),
        detail: text.coverIt,
      }
    case 'hold':
      return {
        title:
          todo.allowedTimes === null
            ? text.holdAll(todo.category)
            : text.hold(todo.category, todo.allowedTimes),
        detail: text.shortUntil(
          todo.name,
          formatNumber(todo.amount),
          formatDate(todo.endsOn),
        ),
      }
    case 'review':
      return { title: messages.review.waiting(todo.count), detail: text.reviewIt }
  }
}
