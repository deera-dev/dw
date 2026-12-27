import { describeLine } from '@/features/capture/describe-line'
import type { NoteLine } from '@/features/capture/note-line'
import { useAccounts } from '@/features/finance/use-finance'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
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

function SavedLines({ box }: { box: ReturnType<typeof useTurnLines>['box'] }) {
  return (
    <div className="flex flex-col gap-2 rounded-panel bg-card p-4">
      <ul className="divide-y divide-line">
        {box.saved.map((line) => (
          <LineText key={line.id} line={line} />
        ))}
      </ul>
      <div className="flex min-h-11 flex-wrap items-center gap-2">
        <p role="status" className="mr-auto font-bold">
          {messages.capture.saved}
        </p>
        <button
          type="button"
          disabled={box.busy}
          onClick={box.startChanging}
          className="pill"
        >
          {messages.capture.change}
        </button>
        <button type="button" disabled={box.busy} onClick={box.undo} className="pill">
          {messages.capture.undo}
        </button>
      </div>
    </div>
  )
}

export function TurnLines({ turn }: { turn: CatTurn }) {
  const { box, dismiss } = useTurnLines(turn)
  const { lines, saved, isDropped } = turn
  const { isReviewing, isChanging } = box
  if (lines.length + saved.length === 0) {
    return isDropped ? <p className="text-muted">{messages.chat.dropped}</p> : null
  }
  return (
    <>
      {saved.length > 0 ? <SavedLines box={box} /> : null}
      {lines.length > 0 && !isChanging ? (
        <section
          aria-label={messages.capture.asking}
          className="flex flex-col gap-2 rounded-panel bg-card px-gutter pt-1 pb-4"
        >
          <ReviewForm box={box} intro={null} isInline />
          <button type="button" onClick={dismiss} className="pill self-start">
            {messages.chat.notNow}
          </button>
        </section>
      ) : (
        <FormMessage problem={isReviewing ? null : box.problem} />
      )}
      <Sheet
        title={messages.capture.changing}
        open={isReviewing && isChanging}
        onClose={box.closeReview}
      >
        <ReviewForm box={box} intro={null} />
      </Sheet>
    </>
  )
}
