import { useEffect, useRef } from 'react'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { RemoveButton } from '@/shared/ui/remove-button'
import { CatAnswer } from './cat-answer'
import { CatSays } from './cat-says'
import { ChatBox } from './chat-box'
import { useChat } from './use-chat'

const text = messages.chat

export function ChatPage() {
  const { turns, isWaiting, send, ask, retry, keepAsNote, clear } = useChat()
  const newest = useRef<HTMLLIElement>(null)
  const lastTurn = turns.at(-1)
  const lastAsked = turns.findLast(({ from }) => from === 'me')?.id
  const isUnanswered = !isWaiting && lastTurn?.from === 'me'

  useEffect(() => {
    if (lastTurn) newest.current?.scrollIntoView({ block: 'start' })
  }, [lastTurn])

  return (
    <div className="flex flex-1 flex-col">
      <BackTitle title={text.title} to="/" />
      <ul aria-live="polite" className="flex flex-col gap-5 px-gutter pb-6">
        {turns.length === 0 ? (
          <CatSays who="jejen">
            <p>{text.hello}</p>
          </CatSays>
        ) : null}
        {turns.map((turn) =>
          turn.from === 'me' ? (
            <li
              key={turn.id}
              ref={turn.id === lastAsked ? newest : null}
              className="ml-10 scroll-mt-4 self-end whitespace-pre-wrap break-words rounded-panel bg-raised px-4 py-3"
            >
              {turn.text}
            </li>
          ) : (
            <CatAnswer
              key={turn.id}
              turn={turn}
              onRetry={retry}
              onKeepAsNote={keepAsNote}
            />
          ),
        )}
        {isWaiting ? (
          <li className="font-bold text-lg text-muted">{text.waiting}</li>
        ) : null}
        {isUnanswered ? (
          <li className="flex flex-wrap items-center gap-3">
            <p>{text.unanswered}</p>
            <button type="button" onClick={() => ask(lastTurn)} className="pill">
              {messages.actions.retry}
            </button>
          </li>
        ) : null}
      </ul>
      {turns.length > 0 && !isWaiting ? (
        <div className="flex flex-col px-gutter pb-4">
          <RemoveButton
            label={text.clear}
            question={text.clearQuestion}
            busy={false}
            onRemove={clear}
          />
        </div>
      ) : null}
      <ChatBox
        asked={turns.flatMap((turn) => (turn.from === 'me' ? turn.text : []))}
        isWaiting={isWaiting}
        onSend={send}
      />
    </div>
  )
}
