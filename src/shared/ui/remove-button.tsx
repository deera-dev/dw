import { useState } from 'react'
import { messages } from '@/shared/messages'
import { Button } from './button'

type RemoveButtonProps = {
  question: string
  busy: boolean
  onRemove: () => void
}

export function RemoveButton({ question, busy, onRemove }: RemoveButtonProps) {
  const [asking, setAsking] = useState(false)

  if (!asking) {
    return (
      <Button quiet onClick={() => setAsking(true)}>
        {messages.actions.remove}
      </Button>
    )
  }
  return (
    <div className="flex flex-col gap-2 border-line border-t pt-4">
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
