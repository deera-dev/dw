import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { Button } from '@/shared/ui/button'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { PageAction } from '@/shared/ui/page-action'
import { SectionTitle } from '@/shared/ui/section-title'
import { Sheet } from '@/shared/ui/sheet'
import { useListSearch } from '@/shared/ui/use-list-search'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import { describeFiles, fullTitle, type HouseholdDocument } from './document'
import { DocumentForm } from './document-form'
import { DocumentViewer } from './document-viewer'
import { NewPinForm } from './pin/new-pin-form'
import { PinGate } from './pin/pin-gate'
import { useAccess } from './pin/use-pin'
import { useDocuments } from './use-documents'

const text = messages.documents
const NEW_DOCUMENT = 'document-new'
const EDITING = 'edit '
const PIN = 'pin'

export function DocumentsPage() {
  const { overlay, open, swap, close } = useOverlay()
  const people = usePeople()
  const { data: documents, isError } = useDocuments()
  const { data: access } = useAccess()
  const { field, found, isSearching } = useListSearch(documents, {
    id: 'documents',
    label: text.search,
    textOf: (document: HouseholdDocument) => fullTitle(document, people),
    sorts: [
      {
        value: 'name',
        label: messages.list.name,
        compare: (a, b) => a.title.localeCompare(b.title),
      },
    ],
    filters: [],
  })
  const isEditing = overlay?.startsWith(EDITING) ?? false
  const chosen = documents?.find(({ id }) => id === overlay?.replace(EDITING, ''))
  const groups = [
    ...people.map(({ id, name, key }) => ({ id, name, mark: key })),
    { id: null, name: text.shared, mark: undefined },
  ]
    .map((group) => ({
      ...group,
      rows: found?.filter(({ owner_id }) => owner_id === group.id) ?? [],
    }))
    .filter(({ rows }) => rows.length > 0)

  const pinTitle = access?.hasPin ? text.pin.change : text.pin.create

  return (
    <>
      <BackTitle title={text.title} to="/menu" />
      <div className="px-gutter">
        {field}
        {isError ? <LoadError /> : null}
        {found?.length === 0 ? (
          <p className="pt-3 text-muted">
            {isSearching ? messages.search.nothing : text.nothing}
          </p>
        ) : null}
      </div>
      {groups.map(({ id, name, mark, rows }) => (
        <section key={name} aria-label={name}>
          <div className="px-gutter">
            <SectionTitle title={name} />
          </div>
          <ul>
            {rows.map((document) => (
              <ListRow
                key={document.id}
                title={document.title}
                detail={describeFiles(document.paths)}
                {...(id && mark && { mark })}
                onOpen={() => open(document.id)}
              />
            ))}
          </ul>
        </section>
      ))}
      {documents || isError ? null : <LoadingRows />}
      {documents ? (
        <p className="px-gutter pt-5 text-muted">{text.keepOriginals}</p>
      ) : null}
      <div className="flex flex-wrap gap-2 px-gutter pt-4">
        {access ? (
          <button type="button" className="pill" onClick={() => open(PIN)}>
            {pinTitle}
          </button>
        ) : null}
        <Link to="/facts" className="pill">
          {text.toFacts}
        </Link>
      </div>
      <PageAction>
        <Button onClick={() => open(NEW_DOCUMENT)}>{text.add}</Button>
      </PageAction>
      <Sheet title={text.add} open={overlay === NEW_DOCUMENT} onClose={close}>
        <DocumentForm edited={undefined} onClose={close} />
      </Sheet>
      <Sheet title={text.edit} open={isEditing && Boolean(chosen)} onClose={close}>
        <PinGate keepsDraft>
          <DocumentForm edited={chosen} onClose={close} />
        </PinGate>
      </Sheet>
      <Sheet title={pinTitle} open={overlay === PIN} onClose={close}>
        <NewPinForm proof={access?.hasPin ? 'pin' : 'none'} onDone={close} />
      </Sheet>
      <Sheet
        title={chosen ? fullTitle(chosen, people) : text.title}
        open={!isEditing && Boolean(chosen)}
        onClose={close}
      >
        {chosen ? (
          <PinGate>
            <DocumentViewer
              title={fullTitle(chosen, people)}
              paths={chosen.paths}
              onEdit={() => swap(`${EDITING}${chosen.id}`)}
            />
          </PinGate>
        ) : null}
      </Sheet>
    </>
  )
}
