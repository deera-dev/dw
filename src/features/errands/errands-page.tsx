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
import { usePeople } from '@/shared/use-people'
import type { Errand } from './api'
import { finishedErrands, groupErrands, openErrands } from './errand'
import { ErrandForm } from './errand-form'
import { ErrandRow } from './errand-row'
import { useErrands } from './use-errands'

const text = messages.errands
const NEW_ERRAND = 'errand-new'

const ERRAND_LIST = {
  id: 'errands',
  label: text.search,
  textOf: ({ title }: Errand) => title,
  sorts: [
    {
      value: 'newest',
      label: messages.list.newest,
      compare: (a: Errand, b: Errand) => b.created_at.localeCompare(a.created_at),
    },
  ],
  filters: [],
}

export function ErrandsPage() {
  const { overlay, open, close } = useOverlay()
  const people = usePeople()
  const { data: errands, isError } = useErrands()
  const waiting = errands && openErrands(errands)
  const { field, found = [], isSearching } = useListSearch(waiting, ERRAND_LIST)
  const finished = isSearching ? [] : finishedErrands(errands ?? [])
  const edited = errands?.find(({ id }) => id === overlay)
  const editButton = ({ id, title }: Errand) => (
    <button
      type="button"
      aria-label={messages.checklist.editItem(title)}
      onClick={() => open(id)}
      className="press min-h-11 rounded-full px-3 font-medium text-muted"
    >
      {messages.actions.edit}
    </button>
  )
  const groups = [
    ...groupErrands(found, people).map(({ id, person, errands: rows }) => ({
      id,
      title: person ? text.forPerson(person.name) : text.anyone,
      rows,
    })),
    { id: 'finished', title: text.finished, rows: finished },
  ].filter(({ rows }) => rows.length > 0)

  return (
    <div className="pb-8">
      <BackTitle title={text.title} to="/menu" />
      <div className="px-gutter">
        {field}
        {isError ? <LoadError /> : null}
        {waiting && found.length === 0 ? (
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
          <ul>
            {rows.map((errand) => (
              <ErrandRow key={errand.id} errand={errand} action={editButton(errand)} />
            ))}
          </ul>
        </section>
      ))}
      {errands || isError ? null : <LoadingRows />}
      <PageAction>
        <Button onClick={() => open(NEW_ERRAND)}>{text.add}</Button>
      </PageAction>
      <Sheet
        title={edited ? text.edit : text.add}
        open={overlay === NEW_ERRAND || Boolean(edited)}
        onClose={close}
      >
        <ErrandForm edited={edited} onClose={close} />
      </Sheet>
    </div>
  )
}
