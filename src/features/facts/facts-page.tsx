import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { hasDate } from '@/shared/household-fact'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { Button } from '@/shared/ui/button'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { PageAction } from '@/shared/ui/page-action'
import { SectionTitle } from '@/shared/ui/section-title'
import { Sheet } from '@/shared/ui/sheet'
import { useListSearch } from '@/shared/ui/use-list-search'
import { useOverlay } from '@/shared/use-overlay'
import type { Fact } from './api'
import { byDate, isDue } from './fact'
import { FactForm } from './fact-form'
import { FactRow } from './fact-row'
import { FinishButton } from './finish-button'
import { useFacts } from './use-facts'
import { useFinishing } from './use-finishing'

const text = messages.facts
const NEW_FACT = 'fact-new'

const FACT_LIST = {
  id: 'facts',
  label: text.search,
  textOf: ({ title, detail }: Fact) => `${title} ${detail ?? ''}`,
  sorts: [
    {
      value: 'name',
      label: messages.list.name,
      compare: (a: Fact, b: Fact) => a.title.localeCompare(b.title),
    },
  ],
  filters: [],
}

const groupOf = ({ kind }: Fact) =>
  hasDate(kind) ? 'dated' : (kind as Exclude<keyof typeof text.groups, 'dated'>)

export function FactsPage() {
  const today = toDateKey(new Date())
  const { overlay, open, close } = useOverlay()
  const [starter, setStarter] = useState('')
  const { data: facts, isError } = useFacts()
  const { field, found = [], isSearching } = useListSearch(facts, FACT_LIST)
  const finishing = useFinishing()
  const edited = facts?.find(({ id }) => id === overlay)
  const isKnown = (title: string) =>
    facts?.some((fact) => fact.title.toLowerCase().startsWith(title.toLowerCase()))
  const starters = Object.values(text.starters).filter((title) => !isKnown(title))
  const canFinish = (fact: Fact) =>
    fact.id in finishing.finished || fact.kind === 'service' || isDue(fact, today)

  function start(title: string) {
    setStarter(title)
    open(NEW_FACT)
  }

  const groups = Object.entries(text.groups)
    .map(([id, title]) => {
      const rows = found.filter((fact) => groupOf(fact) === id)
      return { id, title, rows: id === 'dated' ? byDate(rows) : rows }
    })
    .filter(({ rows }) => rows.length > 0)

  return (
    <div className="pb-8">
      <BackTitle title={text.title} to="/menu" />
      <div className="px-gutter">
        {field}
        {isError ? <LoadError /> : null}
        {facts && found.length === 0 ? (
          <p className="pt-3 text-muted">
            {isSearching ? messages.search.nothing : text.nothing}
          </p>
        ) : null}
      </div>
      {groups.map(({ id, title, rows }) => (
        <section key={id} aria-label={title}>
          <div className="px-gutter">
            <SectionTitle title={title} />
          </div>
          <ul className="divide-y divide-line">
            {rows.map((fact) => (
              <FactRow key={fact.id} fact={fact} today={today}>
                {canFinish(fact) ? (
                  <FinishButton fact={fact} finishing={finishing} />
                ) : null}
                <button
                  type="button"
                  aria-label={messages.checklist.editItem(fact.title)}
                  onClick={() => open(fact.id)}
                  className="press min-h-11 rounded-full px-3 font-medium text-muted"
                >
                  {messages.actions.edit}
                </button>
              </FactRow>
            ))}
          </ul>
        </section>
      ))}
      {facts || isError ? null : <LoadingRows />}
      {facts && starters.length > 0 && !isSearching ? (
        <section aria-label={text.quick} className="px-gutter">
          <SectionTitle title={text.quick} />
          <div className="flex flex-wrap gap-2">
            {starters.map((title) => (
              <button
                key={title}
                type="button"
                className="pill"
                onClick={() => start(title)}
              >
                {title}
              </button>
            ))}
          </div>
        </section>
      ) : null}
      <div className="px-gutter pt-5">
        <Link to="/documents" className="pill">
          {text.toDocuments}
        </Link>
      </div>
      <PageAction>
        <Button onClick={() => start('')}>{text.add}</Button>
      </PageAction>
      <Sheet
        title={edited ? text.edit : text.add}
        open={overlay === NEW_FACT || Boolean(edited)}
        onClose={close}
      >
        <FactForm edited={edited} starter={starter} onClose={close} />
      </Sheet>
    </div>
  )
}
