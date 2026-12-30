import type { ReactNode } from 'react'
import { describeLine } from '@/features/capture/describe-line'
import type { NoteLine } from '@/features/capture/note-line'
import { formatMoment } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { personFill } from '@/shared/person-classes'
import { LineAmount } from './line-amount'

type LineRowProps = {
  line: NoteLine
  person: Person | undefined
  pictureUrl?: string | undefined
  accountName: string | undefined
  toAccountName: string | undefined
  onDrop: (() => void) | null
  children: ReactNode
}

export function LineRow(props: LineRowProps) {
  const { line, person, pictureUrl, accountName, toAccountName, onDrop, children } = props
  const today = toDateKey(new Date())
  const { kind, title, value, detail } = describeLine(line.entry, {
    today,
    accountName,
    toAccountName,
    category: line.category,
  })
  const owner = line.entry.kind === 'money' ? undefined : person
  return (
    <li className="flex gap-3.5 px-gutter py-3">
      {owner ? (
        <span
          aria-hidden
          className={`w-1.5 shrink-0 rounded-full ${personFill[owner.key]}`}
        />
      ) : null}
      <div className="min-w-0 flex-1">
        {pictureUrl ? (
          <img
            src={pictureUrl}
            alt={
              line.reading
                ? messages.capture.readings.picture
                : messages.capture.receipts.picture
            }
            className="mb-3 max-h-80 w-full rounded-control bg-raised object-contain"
          />
        ) : null}
        <p className="text-faint text-sm">{owner ? `${kind}, ${owner.name}` : kind}</p>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="min-w-0 break-words font-bold text-lg">
            {line.reading ? formatMoment(line.reading.takenAt, today) : title}
          </h3>
          <p className="shrink-0 font-extrabold text-xl">
            <LineAmount line={line} words={value} />
          </p>
        </div>
        {detail ? <p className="text-muted">{detail}</p> : null}
        {children}
        {onDrop ? (
          <button
            type="button"
            aria-label={messages.capture.dropLine(title)}
            onClick={onDrop}
            className="press min-h-11 font-bold text-muted"
          >
            {line.receipt?.items.length
              ? messages.capture.dropReceipt
              : messages.capture.drop}
          </button>
        ) : null}
      </div>
    </li>
  )
}
