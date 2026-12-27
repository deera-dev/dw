import type { FormEvent, KeyboardEvent } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { Sheet } from '@/shared/ui/sheet'
import { LONGEST_NOTE } from './draft'
import { ReviewForm } from './review-form'
import { useNoteBox } from './use-note-box'

export function NoteBox() {
  const box = useNoteBox()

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
    <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] mt-auto border-line border-t bg-surface">
      {box.notice ? (
        <div className="flex min-h-13 items-center justify-between gap-3 bg-raised pr-3 pl-gutter">
          <p role="status" className="min-w-0 break-words">
            {box.notice}
          </p>
          {box.undo ? (
            <button
              type="button"
              disabled={box.busy}
              onClick={box.undo}
              className="press min-h-11 shrink-0 px-2 font-bold underline underline-offset-4"
            >
              {messages.capture.undo}
            </button>
          ) : null}
        </div>
      ) : null}
      <form onSubmit={submit} className="px-gutter py-3">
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
            className="field-sizing-content max-h-40 min-h-13 min-w-0 flex-1 resize-none rounded-control bg-raised px-4 py-3.5 text-ink placeholder:text-faint placeholder:opacity-100"
          />
          <div className="shrink-0">
            <Button type="submit" busy={box.busy && !box.isReviewing}>
              {messages.capture.submit}
            </Button>
          </div>
        </div>
      </form>
      <Sheet
        title={messages.capture.review}
        open={box.isReviewing}
        onClose={box.closeReview}
      >
        <ReviewForm box={box} />
      </Sheet>
    </div>
  )
}
