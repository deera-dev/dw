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
import { useListSearch } from '@/shared/ui/use-list-search'
import { usePeople } from '@/shared/use-people'
import { describeActivity } from './describe-activity'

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

function searchText(entry: Tables<'activity_log'>): string {
  const { title, detail } = describeActivity(entry)
  return `${title} ${detail}`
}

export function HistoryPage() {
  const people = usePeople()
  const { data: entries, isError } = useQuery({
    queryKey: queryKeys.activityLog,
    queryFn: fetchActivities,
  })
  const { field, found } = useListSearch(entries, messages.history.search, searchText)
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
      {days.map(({ date: day, items }) => (
        <section key={day}>
          <h2 className="px-gutter pt-5 pb-1 font-bold text-muted">
            {formatDay(day, today)}
          </h2>
          <ul>
            {items.map((entry) => {
              const { title, detail, isShared } = describeActivity(entry)
              const person = people.find(({ id }) => id === entry.actor)
              const actor = person?.name ?? messages.money.someone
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
