import type { FormEvent, KeyboardEvent, ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { LONGEST_NOTE } from './draft'

type BoxFormProps = {
  text: string
  busy: boolean
  isWorking: boolean
  onWrite: (text: string) => void
  onSubmit: () => void
  whenEmpty: ReactNode
  children?: ReactNode
}

export function BoxForm(props: BoxFormProps) {
  const { text, busy, isWorking, onWrite, onSubmit, whenEmpty, children } = props

  function submit(event: FormEvent) {
    event.preventDefault()
    onSubmit()
  }

  function submitOnEnter(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    onSubmit()
  }

  return (
    <form onSubmit={submit} className="px-gutter pt-3">
      {children}
      <div className="flex items-end gap-2">
        <textarea
          aria-label={messages.capture.placeholder}
          placeholder={messages.capture.placeholder}
          rows={1}
          maxLength={LONGEST_NOTE}
          enterKeyHint="send"
          autoComplete="off"
          value={text}
          readOnly={busy}
          onChange={({ target }) => onWrite(target.value)}
          onKeyDown={submitOnEnter}
          className="field-sizing-content max-h-40 min-h-15 min-w-0 flex-1 resize-none rounded-control bg-raised px-4 py-4 text-ink placeholder:text-faint placeholder:opacity-100"
        />
        <div className="shrink-0">
          {text || isWorking ? (
            <Button type="submit" busy={isWorking}>
              {messages.capture.submit}
            </Button>
          ) : (
            whenEmpty
          )}
        </div>
      </div>
    </form>
  )
}
