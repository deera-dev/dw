import type { FormEvent, KeyboardEvent } from 'react'
import { isAiInstalled } from '@/features/capture/ai-switch'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { Sheet } from '@/shared/ui/sheet'
import { LONGEST_NOTE } from './draft'
import { NoticeStrip } from './notice-strip'
import { PictureButton } from './picture-button'
import { ReceiptStrips } from './receipt-strips'
import { ReviewForm } from './review-form'
import { useNoteBox } from './use-note-box'
import { useReceiptBox } from './use-receipt-box'

export function NoteBox() {
  const box = useNoteBox()
  const receipts = useReceiptBox()

  function submit(event: FormEvent) {
    event.preventDefault()
    box.submit()
  }

  function submitOnEnter(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    box.submit()
  }

  return (
    <div className="above-tabs z-10 mt-auto rounded-t-panel bg-surface">
      <ReceiptStrips box={receipts} />
      {box.notice ? (
        <NoticeStrip
          action={
            box.undo && {
              label: messages.capture.undo,
              run: box.undo,
              disabled: box.busy,
            }
          }
        >
          {box.notice}
        </NoticeStrip>
      ) : null}
      <form onSubmit={submit} className="px-gutter pt-3">
        {box.problem && !box.isReviewing ? (
          <div className="pb-3">
            <FormMessage problem={box.problem} />
          </div>
        ) : null}
        <div className="flex items-end gap-2">
          <textarea
            aria-label={messages.capture.placeholder}
            placeholder={messages.capture.placeholder}
            rows={1}
            maxLength={LONGEST_NOTE}
            enterKeyHint="done"
            autoComplete="off"
            value={box.text}
            readOnly={box.busy}
            onChange={({ target }) => box.write(target.value)}
            onKeyDown={submitOnEnter}
            className="field-sizing-content max-h-40 min-h-15 min-w-0 flex-1 resize-none rounded-control bg-raised px-4 py-4 text-ink placeholder:text-faint placeholder:opacity-100"
          />
          <div className="shrink-0">
            {box.text || box.busy || !isAiInstalled ? (
              <Button type="submit" busy={box.busy && !box.isReviewing}>
                {messages.capture.submit}
              </Button>
            ) : (
              <PictureButton
                busy={receipts.progress !== null}
                onChoose={receipts.submit}
              />
            )}
          </div>
        </div>
      </form>
      <Sheet
        title={messages.capture.review}
        open={box.isReviewing}
        onClose={box.closeReview}
      >
        <ReviewForm box={box} intro={box.text} />
      </Sheet>
      <Sheet
        title={messages.capture.review}
        open={receipts.isReviewing}
        onClose={receipts.closeReview}
      >
        <ReviewForm box={receipts} intro={receipts.report} pictures={receipts.pictures} />
      </Sheet>
    </div>
  )
}
