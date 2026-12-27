import { type Note, useOpenNotes } from '@/features/capture/notes'
import { formatMoment } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { Sheet } from '@/shared/ui/sheet'
import { useListSearch } from '@/shared/ui/use-list-search'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import { NoteForm } from './note-form'

const NOTE_LIST = {
  id: 'notes',
  label: messages.notes.search,
  textOf: ({ body }: Note) => body,
  sorts: [
    {
      value: 'newest',
      label: messages.list.newest,
      compare: (a: Note, b: Note) => b.created_at.localeCompare(a.created_at),
    },
  ],
  filters: [],
}

export function NotesPage() {
  const { overlay, open, close } = useOverlay()
  const people = usePeople()
  const { data: notes, isError } = useOpenNotes()
  const { field, found, isSearching } = useListSearch(notes, NOTE_LIST)
  const opened = notes?.find(({ id }) => id === overlay)
  const today = toDateKey(new Date())

  return (
    <div className="pb-8">
      <BackTitle title={messages.menu.notes} to="/menu" />
      <div className="px-gutter">
        {field}
        {isError ? <LoadError /> : null}
        {found?.length === 0 ? (
          <p className="pt-3 text-muted">
            {isSearching ? messages.search.nothing : messages.notes.nothing}
          </p>
        ) : null}
      </div>
      <ul className="pt-3">
        {found?.map((note) => {
          const person = people.find(({ id }) => id === note.created_by)
          return (
            <ListRow
              key={note.id}
              mark={person?.key ?? 'nobody'}
              title={note.body}
              detail={[person?.name, formatMoment(note.created_at, today)]
                .filter(Boolean)
                .join(', ')}
              onOpen={() => open(note.id)}
            />
          )
        })}
      </ul>
      {notes || isError ? null : <LoadingRows />}
      <Sheet title={messages.notes.one} open={Boolean(opened)} onClose={close}>
        {opened ? <NoteForm note={opened} onClose={close} /> : null}
      </Sheet>
    </div>
  )
}
