import { describeLine } from '@/features/capture/describe-line'
import type { NoteLine } from '@/features/capture/note-line'
import { useAccounts } from '@/features/finance/use-finance'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { Sheet } from '@/shared/ui/sheet'
import { ReviewForm } from '../capture/review-form'
import type { CatTurn } from './turn'
import { useTurnLines } from './use-turn-lines'

function LineText({ line }: { line: NoteLine }) {
  const { data: accounts = [] } = useAccounts()
  const { kind, title, value, detail } = describeLine(line.entry, {
    today: toDateKey(new Date()),
    accountName: accounts.find(({ id }) => id === line.accountId)?.name,
    category: line.category,
  })
  return (
    <li className="py-3 first:pt-0">
      <p className="text-faint text-sm">{kind}</p>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="min-w-0 break-words font-bold text-lg">{title}</p>
        <p className="shrink-0 font-extrabold text-lg">{value}</p>
      </div>
      {detail ? <p className="text-muted">{detail}</p> : null}
    </li>
  )
}

export function TurnLines({ turn }: { turn: CatTurn }) {
  const { box, undo, openReview, dismiss } = useTurnLines(turn)
  const { lines, saved, isDropped } = turn
  if (lines.length + saved.length === 0) {
    return isDropped ? <p className="text-muted">{messages.chat.dropped}</p> : null
  }
  return (
    <div className="flex flex-col gap-2 rounded-panel bg-card p-4">
      <ul className="divide-y divide-line">
        {[...saved, ...lines].map((line) => (
          <LineText key={line.id} line={line} />
        ))}
      </ul>
      <FormMessage problem={box.isReviewing ? null : box.problem} />
      {lines.length > 0 ? (
        <>
          <Button busy={box.busy} onClick={box.saveReviewed}>
            {messages.actions.save}
          </Button>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={openReview} className="pill">
              {messages.capture.change}
            </button>
            <button type="button" onClick={dismiss} className="pill">
              {messages.chat.notNow}
            </button>
          </div>
        </>
      ) : (
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p role="status" className="font-bold">
            {messages.actions.saved}
          </p>
          <button type="button" disabled={box.busy} onClick={undo} className="pill">
            {messages.capture.undo}
          </button>
        </div>
      )}
      <Sheet
        title={messages.capture.review}
        open={box.isReviewing}
        onClose={box.closeReview}
      >
        <ReviewForm box={box} intro={null} />
      </Sheet>
    </div>
  )
}
