import { formatMoment } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { ListRow } from '@/shared/ui/list-row'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'

export type LogEntry = { id: string; time: string; label: string }

type LogSheetProps = { name: string; title: string; entries: LogEntry[] }

export function LogSheet({ name, title, entries }: LogSheetProps) {
  const { overlay, open, close } = useOverlay()
  const today = toDateKey(new Date())
  return (
    <Sheet title={title} open={overlay === name} onClose={close}>
      <ul className="-mx-gutter divide-y divide-line">
        {entries.map(({ id, time, label }) => (
          <ListRow
            key={id}
            title={label}
            detail={formatMoment(time, today)}
            onOpen={() => open(id)}
          />
        ))}
      </ul>
      {entries.length === 0 ? (
        <p className="py-3 text-muted">{messages.health.noLogs}</p>
      ) : null}
    </Sheet>
  )
}
