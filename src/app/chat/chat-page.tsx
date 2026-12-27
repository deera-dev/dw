import { useLocation } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { Cat } from '@/shared/cats/cat'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { RemoveButton } from '@/shared/ui/remove-button'
import { SUBJECTS } from '../cats/subjects'
import { CatAnswer } from './cat-answer'
import { ChatBox } from './chat-box'
import { ChatHello } from './chat-hello'
import { useChat } from './use-chat'

const text = messages.chat

export function ChatPage() {
  const { turns, isWaiting, send, ask, retry, keepAsNote, clear } = useChat()
  const about = useLocation({ select: ({ state }) => state.about })
  const { page, questions } = SUBJECTS[about?.subject ?? 'day']
  const newest = useRef<HTMLLIElement>(null)
  const lastTurn = turns.at(-1)
  const lastAsked = turns.findLast(({ from }) => from === 'me')?.id
  const isUnanswered = !isWaiting && lastTurn?.from === 'me'

  useEffect(() => {
    if (lastTurn) newest.current?.scrollIntoView({ block: 'start' })
  }, [lastTurn])

  return (
    <div className="flex flex-1 flex-col">
      <BackTitle title={text.title} to={page} />
      <ul aria-live="polite" className="flex flex-col gap-5 px-gutter pb-6">
        {turns.length === 0 ? <ChatHello /> : null}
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
          <li className="flex items-center gap-2 font-bold text-lg text-muted">
            <Cat who="joji" mood="thinking" pose="head" alt="" className="size-14" />
            <Cat who="jejen" mood="thinking" pose="head" alt="" className="size-14" />
            {text.waiting}
          </li>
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
        examples={[
          ...(about?.question ? [about.question] : []),
          ...(about ? questions : []),
        ]}
        asked={turns.flatMap((turn) => (turn.from === 'me' ? turn.text : []))}
        isWaiting={isWaiting}
        onSend={send}
      />
    </div>
  )
}
