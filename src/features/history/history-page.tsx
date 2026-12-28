import { useQuery } from '@tanstack/react-query'
import type { Tables } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { formatDay, formatTime } from '@/shared/format'
import { groupByDay } from '@/shared/group-by-day'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { queryKeys } from '@/shared/query-keys'
import { BackTitle } from '@/shared/ui/back-title'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { useListSearch } from '@/shared/ui/use-list-search'
import { usePeople } from '@/shared/use-people'
import { ACTIVITY_KINDS, describeActivity, isFilledByDw } from './describe-activity'

const SHOWN_ENTRIES = 200

function fetchActivities() {
  return unwrap(
    supabase
      .from('activity_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(SHOWN_ENTRIES),
  )
}

type Entry = Tables<'activity_log'>

function searchText(entry: Entry): string {
  const { title, detail } = describeActivity(entry)
  return `${title} ${detail}`
}

const SORTS = [
  {
    value: 'newest',
    label: messages.list.newest,
    compare: (a: Entry, b: Entry) => b.created_at.localeCompare(a.created_at),
  },
  {
    value: 'oldest',
    label: messages.list.oldest,
    compare: (a: Entry, b: Entry) => a.created_at.localeCompare(b.created_at),
  },
]

const KIND = {
  id: 'kind',
  label: messages.list.kind,
  options: ACTIVITY_KINDS,
  test: ({ table_name: table }: Entry, value: string) =>
    ACTIVITY_KINDS.some((kind) => kind.value === value && kind.tables.includes(table)),
}

export function HistoryPage() {
  const people = usePeople()
  const { data: entries, isError } = useQuery({
    queryKey: queryKeys.activityLog,
    queryFn: fetchActivities,
  })
  const { field, found } = useListSearch(entries, {
    id: 'history',
    label: messages.history.search,
    textOf: searchText,
    sorts: SORTS,
    filters: [
      {
        id: 'person',
        label: messages.list.person,
        options: people.map(({ id, name }) => ({ value: id, label: name })),
        test: (entry, person) =>
          entry.actor === person && !describeActivity(entry).isShared,
      },
      KIND,
    ],
  })
  const today = toDateKey(new Date())
  const days = groupByDay(found ?? [], (entry) => toDateKey(new Date(entry.created_at)))

  return (
    <div className="pb-8">
      <BackTitle title={messages.menu.history} to="/menu" />
      <div className="px-gutter">
        {field}
        {isError ? <LoadError /> : null}
        {found?.length === 0 ? (
          <p className="pt-3 text-muted">{messages.history.nothing}</p>
        ) : null}
      </div>
      {entries || isError ? null : <LoadingRows />}
      {days.map(({ date: day, items }) => (
        <section key={day}>
          <h2 className="px-gutter pt-6 pb-2 font-bold text-muted">
            {formatDay(day, today)}
          </h2>
          <ul>
            {items.map((entry) => {
              const { title, detail, isShared } = describeActivity(entry)
              const person = people.find(({ id }) => id === entry.actor)
              const actor =
                person?.name ??
                (isFilledByDw(entry) ? messages.history.dw : messages.money.someone)
              return (
                <ListRow
                  key={entry.id}
                  mark={(!isShared && person?.key) || 'nobody'}
                  title={title}
                  detail={[isShared ? '' : actor, detail].filter(Boolean).join(', ')}
                  value={formatTime(entry.created_at)}
                />
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
