import { useUserId } from '@/shared/session/session-store'
import type { LinesState } from '../capture/lines-state'
import { useLines } from '../capture/use-lines'
import { changeTurn, useChatStore } from './chat-store'
import type { CatTurn } from './turn'

export function useTurnLines(turn: CatTurn) {
  const personId = useUserId()
  const { id, noteIds } = turn
  const change = (patch: Partial<CatTurn>) => changeTurn(personId, id, patch)

  function read(): LinesState {
    const { turns } = useChatStore.getState()
    const now = turns.find((one) => one.id === id)
    return now && now.from !== 'me' ? now : turn
  }

  const box = useLines({
    review: id,
    store: { state: turn, read, change },
    onSaved: () => box.markNotes(noteIds, true),
    onUndone: () => {
      change({ isDropped: true })
      box.markNotes(noteIds, false)
    },
  })

  return {
    box,
    dismiss: () => change({ lines: [], isDropped: true, problem: null }),
  }
}
