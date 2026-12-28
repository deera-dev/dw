import { useState } from 'react'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { FormMessage } from '@/shared/ui/form-message'
import type { Proposal, RecordChange } from '../change/change'
import { useChanging } from '../change/use-changing'
import { changeTurn, useChatStore } from './chat-store'
import type { CatTurn } from './turn'

const text = messages.chat.changes

function Choices({
  choices,
  busy,
  onChoose,
}: {
  choices: Proposal[]
  busy: boolean
  onChoose: (proposal: Proposal) => void
}) {
  return (
    <ul className="flex flex-col gap-2">
      {choices.map((proposal) => (
        <li key={proposal.id}>
          <button
            type="button"
            disabled={busy}
            onClick={() => onChoose(proposal)}
            className="press min-h-13 w-full rounded-control bg-raised px-4 py-2 text-left"
          >
            <span className="block break-words font-bold">{proposal.title}</span>{' '}
            <span className="block text-muted text-sm">
              {text.fromTo(proposal.was, proposal.becomes)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Done({ proposal, isUndone }: { proposal: Proposal; isUndone: boolean }) {
  const { title, was, becomes, note } = proposal
  return (
    <div>
      <p className="break-words font-bold text-lg">{title}</p>
      <p className={isUndone ? 'text-muted' : 'text-faint line-through'}>{was}</p>
      {isUndone ? null : <p className="break-words font-bold">{becomes}</p>}
      {note && !isUndone ? <p className="pt-1 text-muted text-sm">{note}</p> : null}
    </div>
  )
}

function ChangeCard({ turnId, change }: { turnId: string; change: RecordChange }) {
  const personId = useUserId()
  const { run } = useChanging()
  const [busy, setBusy] = useState(false)
  const { id, choices, done, isUndone, problem } = change

  async function press(proposal: Proposal, isBack: boolean) {
    setBusy(true)
    const patch = await run(proposal, isBack)
    const turn = useChatStore.getState().turns.find((each) => each.id === turnId)
    const changes = turn && turn.from !== 'me' ? (turn.changes ?? []) : []
    changeTurn(personId, turnId, {
      changes: changes.map((each) => (each.id === id ? { ...each, ...patch } : each)),
    })
    setBusy(false)
  }

  return (
    <div className="flex flex-col gap-2 rounded-panel bg-card p-4">
      {done ? (
        <Done proposal={done} isUndone={isUndone} />
      ) : (
        <Choices
          choices={choices}
          busy={busy}
          onChoose={(proposal) => press(proposal, false)}
        />
      )}
      <FormMessage problem={problem} />
      {done ? (
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p role="status" className="font-bold">
            {isUndone ? messages.capture.undone : messages.actions.saved}
          </p>
          {isUndone ? null : (
            <button
              type="button"
              disabled={busy}
              onClick={() => press(done, true)}
              className="pill"
            >
              {messages.capture.undo}
            </button>
          )}
        </div>
      ) : null}
    </div>
  )
}

export function TurnChanges({ turn }: { turn: CatTurn }) {
  return turn.changes?.map((change) => (
    <ChangeCard key={change.id} turnId={turn.id} change={change} />
  ))
}
