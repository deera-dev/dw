import { useNavigate, useRouter, useSearch } from '@tanstack/react-router'
import { type FormEvent, useState } from 'react'
import { SignedAmount } from '@/features/finance/signed-amount'
import { Cat } from '@/shared/cats/cat'
import { messages } from '@/shared/messages'
import { Field } from '@/shared/ui/field'
import { ListRow } from '@/shared/ui/list-row'
import { PageTitle } from '@/shared/ui/page-title'
import { SectionTitle } from '@/shared/ui/section-title'
import { features, type Result } from './features'
import { findRecords } from './find-records'
import { type Group, useRecords } from './use-records'

const SHOWN_AT_FIRST = 5
const text = messages.search

function ResultGroup({
  group,
  onOpen,
}: {
  group: Group
  onOpen: (result: Result) => void
}) {
  const [showsAll, setShowsAll] = useState(false)
  const { kind, results } = group
  const shown = showsAll ? results : results.slice(0, SHOWN_AT_FIRST)
  return (
    <section>
      <div className="px-gutter">
        <SectionTitle title={text.kinds[kind]} />
      </div>
      <ul>
        {shown.map((result) => (
          <ListRow
            key={result.id}
            title={result.title}
            detail={result.detail}
            value={result.money ? <SignedAmount {...result.money} /> : null}
            onOpen={() => onOpen(result)}
          />
        ))}
      </ul>
      {shown.length < results.length ? (
        <div className="px-gutter pt-3">
          <button type="button" className="pill" onClick={() => setShowsAll(true)}>
            {text.showAll(results.length)}
          </button>
        </div>
      ) : null}
    </section>
  )
}

export function SearchPage() {
  const navigate = useNavigate()
  const router = useRouter()
  const { q: start = '' } = useSearch({ from: '/search' })
  const [query, setQuery] = useState(start)
  const records = useRecords()
  const { groups, isGuess } = findRecords(records, query)
  const isEmpty = !query.trim()
  const shown: Group[] = isEmpty
    ? [{ kind: 'features', results: features.slice(0, SHOWN_AT_FIRST) }]
    : groups

  function open({ href, overlay }: Result) {
    router.history.push(href, overlay ? { overlay } : {})
  }

  function search(next: string) {
    setQuery(next)
    navigate({ to: '/search', search: { q: next }, replace: true })
  }

  function openOnlyResult(event: FormEvent) {
    event.preventDefault()
    const results = groups.flatMap((group) => group.results)
    const [only] = results
    if (only && results.length === 1) open(only)
  }

  return (
    <div className="pb-8">
      <PageTitle title={text.title} isSearch />
      <search className="block px-gutter">
        <form onSubmit={openOnlyResult}>
          <Field
            autoFocus
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            label={text.placeholder}
            value={query}
            onChange={({ target }) => search(target.value)}
          />
        </form>
      </search>
      <div role="status" className="px-gutter">
        {!isEmpty && groups.length === 0 ? (
          <div className="flex items-center gap-3 pt-5 text-muted">
            <Cat who="jejen" mood="thinking" pose="head" alt="" className="size-16" />
            <p>{text.nothing}</p>
          </div>
        ) : null}
        {isGuess && groups.length > 0 ? (
          <p className="pt-5 text-muted">{text.guess}</p>
        ) : null}
      </div>
      {shown.map((group) => (
        <ResultGroup key={`${group.kind}-${query}`} group={group} onOpen={open} />
      ))}
    </div>
  )
}
