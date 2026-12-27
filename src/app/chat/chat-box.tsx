import { useState } from 'react'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { BoxForm } from '../capture/box-form'
import { PictureButton } from '../capture/picture-button'
import { ReceiptReview } from '../capture/receipt-review'
import { ReceiptStrips } from '../capture/receipt-strips'
import { useReceiptBox } from '../capture/use-receipt-box'

const MOST_EXAMPLES = 2

type ChatBoxProps = {
  examples: string[]
  asked: string[]
  isWaiting: boolean
  onSend: (text: string) => boolean
}

export function ChatBox({ examples: first, asked, isWaiting, onSend }: ChatBoxProps) {
  const personId = useUserId()
  const receipts = useReceiptBox()
  const [text, setText] = useState('')
  const examples = [...new Set([...first, ...messages.chat.examples])]
    .filter((example) => !asked.includes(example))
    .slice(0, MOST_EXAMPLES)

  return (
    <div key={personId} className="above-tabs z-10 mt-auto rounded-t-panel bg-surface">
      <ReceiptStrips box={receipts} />
      <BoxForm
        text={text}
        busy={false}
        isWorking={isWaiting}
        onWrite={setText}
        onSubmit={() => {
          if (onSend(text)) setText('')
        }}
        whenEmpty={
          <PictureButton busy={receipts.progress !== null} onChoose={receipts.submit} />
        }
      >
        {text || isWaiting ? null : (
          <div className="flex flex-wrap gap-2 pb-3">
            {examples.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => onSend(example)}
                className="pill"
              >
                {example}
              </button>
            ))}
          </div>
        )}
      </BoxForm>
      <ReceiptReview box={receipts} />
    </div>
  )
}
