import { messages } from '@/shared/messages'
import { NoticeStrip } from './notice-strip'
import { SavedStrip } from './saved-strip'
import type { useReceiptBox } from './use-receipt-box'

const text = messages.capture.receipts

export function ReceiptStrips({ box }: { box: ReturnType<typeof useReceiptBox> }) {
  const { progress, report, problem, retry, waiting } = box
  return (
    <>
      {progress ? (
        <NoticeStrip>{text.reading(progress.done, progress.total)}</NoticeStrip>
      ) : null}
      <SavedStrip
        lines={box.saved}
        busy={box.busy}
        onChange={box.startChanging}
        onUndo={box.undo}
        onSwap={box.swapSaved}
      />
      {box.isUndone ? <NoticeStrip>{messages.capture.undone}</NoticeStrip> : null}
      {problem && !box.isReviewing ? <NoticeStrip>{problem}</NoticeStrip> : null}
      {report ? (
        <NoticeStrip
          actions={retry ? [{ label: messages.actions.retry, run: retry }] : []}
        >
          {report}
        </NoticeStrip>
      ) : null}
      {waiting > 0 && !progress ? (
        <NoticeStrip actions={[{ label: text.open, run: box.openReview }]}>
          {text.waiting(waiting)}
        </NoticeStrip>
      ) : null}
    </>
  )
}
