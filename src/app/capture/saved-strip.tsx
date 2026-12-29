import { describeLine } from '@/features/capture/describe-line'
import { withReading } from '@/features/capture/find-missing'
import type { NoteLine } from '@/features/capture/note-line'
import { useAccounts } from '@/features/finance/use-finance'
import { formatMoment } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { usePeople } from '@/shared/use-people'
import { LineAmount } from './line-amount'
import { NoticeStrip } from './notice-strip'

const MOST_SHOWN = 3

const text = messages.capture

function ownerOf(people: Person[], { reading }: NoteLine): Person | undefined {
  return people.find(({ id, isMe }) => (reading?.ownerId ? id === reading.ownerId : isMe))
}

type Saved = { id: string; line: NoteLine; said: string; detail: string }

function useSavedLines(lines: NoteLine[]): Saved[] {
  const { data: accounts = [] } = useAccounts()
  const people = usePeople()
  const today = toDateKey(new Date())
  const nameOf = (accountId: string | null) =>
    accounts.find(({ id }) => id === accountId)?.name
  return lines.map((line) => {
    const { id, entry, record } = line
    const { kind, title, value, detail } = describeLine(entry, {
      today,
      accountName: nameOf(line.accountId),
      toAccountName: nameOf(line.toAccountId),
      category: line.category,
    })
    const name = title === text.now ? kind : title
    if (line.reading) {
      const owner = ownerOf(people, line)?.name ?? ''
      return line.reading.isNoted
        ? { id, line, said: text.readings.noted(name, value, owner), detail: '' }
        : {
            id,
            line,
            said: text.savedLine(name, value),
            detail: [formatMoment(line.reading.takenAt, today), owner, detail]
              .filter(Boolean)
              .join(', '),
          }
    }
    if (record?.status === 'merged') {
      return { id, line, said: text.alreadyThere(name, value), detail: '' }
    }
    if (record?.status === 'needs_review') {
      return { id, line, said: text.inMoney(name, value), detail: '' }
    }
    const said = value ? text.savedLine(name, value) : `${text.saved}: ${name}`
    return { id, line, said, detail }
  })
}

type SavedStripProps = {
  lines: NoteLine[]
  busy: boolean
  onChange: () => void
  onUndo: () => void
  onSwap?: (lines: NoteLine[]) => void
}

export function SavedStrip({ lines, busy, onChange, onUndo, onSwap }: SavedStripProps) {
  const saved = useSavedLines(lines)
  const people = usePeople()
  const [only] = lines.length === 1 ? lines : []
  const other = only?.reading && people.find(({ id }) => id !== ownerOf(people, only)?.id)
  if (saved.length === 0) return null
  const arePricesLost = lines.some(({ record }) => record?.arePricesLost)
  return (
    <NoticeStrip
      actions={[
        ...(other && onSwap
          ? [
              {
                label: text.readings.ownedBy(other.name),
                run: () =>
                  onSwap([withReading(only, { ownerId: other.id, isNoted: false })]),
                disabled: busy,
              },
            ]
          : []),
        { label: text.change, run: onChange, disabled: busy },
        { label: text.undo, run: onUndo, disabled: busy },
      ]}
    >
      {saved.slice(0, MOST_SHOWN).map(({ id, line, said, detail }) => (
        <span key={id} className="block">
          <span className="block font-bold">
            <LineAmount line={line} words={said} />
          </span>
          {detail ? <span className="block text-muted text-sm">{detail}</span> : null}
        </span>
      ))}
      {saved.length > MOST_SHOWN ? text.andMore(saved.length - MOST_SHOWN) : null}
      {arePricesLost ? <span className="block">{text.receipts.pricesLost}</span> : null}
    </NoticeStrip>
  )
}
