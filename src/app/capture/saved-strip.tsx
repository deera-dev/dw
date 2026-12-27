import { describeLine } from '@/features/capture/describe-line'
import type { NoteLine } from '@/features/capture/note-line'
import { useAccounts } from '@/features/finance/use-finance'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { NoticeStrip } from './notice-strip'

const MOST_SHOWN = 3

const text = messages.capture

type Saved = { id: string; said: string; detail: string }

function useSavedLines(lines: NoteLine[]): Saved[] {
  const { data: accounts = [] } = useAccounts()
  const nameOf = (accountId: string | null) =>
    accounts.find(({ id }) => id === accountId)?.name
  return lines.map((line) => {
    const { id, entry, record } = line
    const { kind, title, value, detail } = describeLine(entry, {
      today: toDateKey(new Date()),
      accountName: nameOf(line.accountId),
      toAccountName: nameOf(line.toAccountId),
      category: line.category,
    })
    const name = title === text.now ? kind : title
    if (record?.status === 'merged') {
      return { id, said: text.alreadyThere(name, value), detail: '' }
    }
    if (record?.status === 'needs_review') {
      return { id, said: text.inMoney(name, value), detail: '' }
    }
    const said = value ? text.savedLine(name, value) : `${text.saved}: ${name}`
    return { id, said, detail }
  })
}

type SavedStripProps = {
  lines: NoteLine[]
  busy: boolean
  onChange: () => void
  onUndo: () => void
}

export function SavedStrip({ lines, busy, onChange, onUndo }: SavedStripProps) {
  const saved = useSavedLines(lines)
  if (saved.length === 0) return null
  const arePricesLost = lines.some(({ record }) => record?.arePricesLost)
  return (
    <NoticeStrip
      actions={[
        { label: text.change, run: onChange, disabled: busy },
        { label: text.undo, run: onUndo, disabled: busy },
      ]}
    >
      {saved.slice(0, MOST_SHOWN).map(({ id, said, detail }) => (
        <span key={id} className="block">
          <span className="block font-bold">{said}</span>
          {detail ? <span className="block text-muted text-sm">{detail}</span> : null}
        </span>
      ))}
      {saved.length > MOST_SHOWN ? text.andMore(saved.length - MOST_SHOWN) : null}
      {arePricesLost ? <span className="block">{text.receipts.pricesLost}</span> : null}
    </NoticeStrip>
  )
}
