import { messages } from '@/shared/messages'
import { NoticeStrip } from './notice-strip'
import type { useReceiptBox } from './use-receipt-box'

const text = messages.capture.receipts

export function ReceiptStrips({ box }: { box: ReturnType<typeof useReceiptBox> }) {
  const { lines, progress, report, notice, problem, undo, retry, busy } = box
  const said = [notice, box.isReviewing ? null : problem].filter(Boolean)
  return (
    <>
      {progress ? (
        <NoticeStrip>{text.reading(progress.done, progress.total)}</NoticeStrip>
      ) : null}
      {said.length > 0 ? (
        <NoticeStrip
          action={undo && { label: messages.capture.undo, run: undo, disabled: busy }}
        >
          {said.join(' ')}
        </NoticeStrip>
      ) : null}
      {report ? (
        <NoticeStrip action={retry && { label: messages.actions.retry, run: retry }}>
          {report}
        </NoticeStrip>
      ) : null}
      {lines.length > 0 && !progress ? (
        <NoticeStrip action={{ label: text.open, run: box.openReview }}>
          {text.waiting(lines.length)}
        </NoticeStrip>
      ) : null}
    </>
  )
}
