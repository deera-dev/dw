import type { ReactNode } from 'react'
import { TodoList } from '@/features/finance/assistant/todo-list'
import { useMoneyTodo } from '@/features/finance/assistant/use-assistant'
import { messages } from '@/shared/messages'
import { SectionTitle } from '@/shared/ui/section-title'
import { useNow } from '@/shared/use-now'
import { DayLead } from './day-lead'
import { type DayPart, dayPartOf } from './day-part'
import { ErrandsNow } from './errands-now'
import { FactsNow } from './facts-now'
import { OutingsNow } from './outings-now'
import { Today } from './today'
import { Tomorrow } from './tomorrow'

const MOST_TODOS = 3

type Section = 'lead' | 'errands' | 'today' | 'tomorrow' | 'todo'

const ORDER: Record<DayPart, Section[]> = {
  morning: ['todo', 'errands', 'today'],
  midday: ['lead', 'errands', 'today', 'todo'],
  afternoon: ['lead', 'errands', 'today', 'todo'],
  evening: ['lead', 'errands', 'today', 'tomorrow', 'todo'],
}

export function DayAhead() {
  const now = useNow()
  const { data: todos = [] } = useMoneyTodo()
  const part = dayPartOf(now)
  const isBelowTodos = part === 'morning' && todos.length > 0
  const sections: Record<Section, ReactNode> = {
    lead: <DayLead now={now} />,
    errands: (
      <>
        <OutingsNow now={now} />
        <ErrandsNow now={now} />
        <FactsNow now={now} />
      </>
    ),
    today: (
      <>
        {isBelowTodos ? (
          <div className="px-gutter">
            <SectionTitle title={messages.home.today} />
          </div>
        ) : null}
        <Today now={now} />
      </>
    ),
    tomorrow: <Tomorrow now={now} />,
    todo: <TodoList most={MOST_TODOS} />,
  }
  return ORDER[part].map((section) => (
    <div key={section} className={section === 'today' ? 'not-first:pt-3' : ''}>
      {sections[section]}
    </div>
  ))
}
