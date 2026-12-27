import { useState } from 'react'
import { messages } from '@/shared/messages'
import { Button } from './button'

type RemoveButtonProps = {
  label?: string
  question: string
  busy: boolean
  onRemove: () => void
}

export function RemoveButton({
  label = messages.actions.remove,
  question,
  busy,
  onRemove,
}: RemoveButtonProps) {
  const [asking, setAsking] = useState(false)

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="press min-h-11 self-center rounded-full px-6 font-bold text-danger"
      >
        {label}
      </button>
    )
  }
  return (
    <div className="flex flex-col gap-3 rounded-panel bg-surface p-4">
      <p role="alert" className="font-bold">
        {question}
      </p>
      <div className="flex gap-2">
        <Button quiet className="bg-raised" onClick={() => setAsking(false)}>
          {messages.actions.keep}
        </Button>
        <Button busy={busy} onClick={onRemove}>
          {messages.actions.remove}
        </Button>
      </div>
    </div>
  )
}
