import { Link, useSearch } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import type { BillTodo, PurchaseTodo, Todo } from '../assistant/todo'
import { useMoneyTodo } from '../assistant/use-assistant'
import type { MoneyEntry } from '../review/api'
import { useOpenEntries } from '../review/use-review'
import { BillQuestion } from './bill-question'
import { EntryQuestion } from './entry-question'
import { PurchaseQuestion } from './purchase-question'
import type { QuestionSearch } from './question-search'

const text = messages.question
const LINK =
  'press flex min-h-15 items-center justify-center rounded-full bg-action font-bold text-lg text-on-action'

type Question = { title: string; content: ReactNode }

const isBill = (todo: Todo): todo is BillTodo & { category: string } =>
  todo.type === 'bill' && todo.category !== null
const isAsking = (todo: Todo): todo is PurchaseTodo => todo.type === 'asking'

function findQuestion(
  search: QuestionSearch,
  entries: MoneyEntry[],
  todos: Todo[],
): Question | null {
  const entry = entries.find(({ id }) => id === search.entry)
  if (entry) {
    const isDouble = entry.reason === 'possible_double'
    return {
      title: isDouble ? text.isDouble : text.whereTo,
      content: <EntryQuestion key={entry.id} entry={entry} />,
    }
  }
  const asked = todos.filter(isAsking).find((todo) => todo.purchaseId === search.purchase)
  if (asked) {
    return { title: text.mayBuy, content: <PurchaseQuestion todo={asked} /> }
  }
  const bill = todos.filter(isBill).find(({ pocketId }) => pocketId === search.bill)
  return bill ? { title: text.bill, content: <BillQuestion bill={bill} /> } : null
}

function Answered({ next }: { next: MoneyEntry | undefined }) {
  return (
    <div className="flex flex-col gap-4 px-gutter">
      <p className="text-lg">{text.answered}</p>
      {next ? (
        <Link to="/money/question" search={{ entry: next.id }} replace className={LINK}>
          {text.next}
        </Link>
      ) : (
        <Link to="/" replace className={LINK}>
          {text.home}
        </Link>
      )}
    </div>
  )
}

export function QuestionPage() {
  const search = useSearch({ from: '/money/question' })
  const entries = useOpenEntries()
  const todos = useMoneyTodo()
  const isReady = search.entry ? entries.data : todos.data
  const hasFailed = search.entry ? entries.isError : todos.isError
  const question = isReady
    ? findQuestion(search, entries.data ?? [], todos.data ?? [])
    : null

  return (
    <div className="pb-8">
      <BackTitle title={question?.title ?? text.title} to="/" />
      {hasFailed && !isReady ? (
        <div className="px-gutter">
          <LoadError />
        </div>
      ) : null}
      {isReady || hasFailed ? null : <LoadingRows />}
      {question ? <div className="panel py-5">{question.content}</div> : null}
      {isReady && !question ? <Answered next={entries.data?.[0]} /> : null}
    </div>
  )
}
