import { findLineProblem } from '@/features/capture/line-problem'
import type { NoteLine } from '@/features/capture/note-line'
import { useUserId } from '@/shared/session/session-store'
import { useOverlay } from '@/shared/use-overlay'
import type { LineBox } from '../capture/use-lines'
import { useSaving } from '../capture/use-saving'
import { changeTurn } from './chat-store'
import type { CatTurn } from './turn'

export function useTurnLines(turn: CatTurn) {
  const personId = useUserId()
  const { overlay, open, close } = useOverlay()
  const saving = useSaving()
  const { id, lines, saved, noteIds, problem } = turn
  const isReviewing = overlay === id && lines.length > 0
  const change = (patch: Partial<CatTurn>) => changeTurn(personId, id, patch)

  function setLines(next: NoteLine[]) {
    change({ lines: next, problem: null })
  }

  async function save() {
    const now = new Date()
    const missing = lines.map((line) => findLineProblem(line, now)).find(Boolean)
    if (missing) {
      change({ problem: missing })
      if (!isReviewing) open(id)
      return
    }
    const result = await saving.save(lines)
    change({
      lines: result.left,
      saved: [...saved, ...result.saved],
      problem: result.problem,
    })
    if (result.problem) return
    saving.markNotes(noteIds, true)
    if (isReviewing) close()
  }

  async function undo() {
    const result = await saving.undo(saved)
    const isDropped = result.left.length === 0
    change({ saved: result.left, problem: result.problem, isDropped })
    if (isDropped) saving.markNotes(noteIds, false)
  }

  function drop(lineId: string) {
    const left = lines.filter((line) => line.id !== lineId)
    setLines(left)
    if (left.length === 0) close()
  }

  const box: LineBox = {
    lines,
    change: (changed) =>
      setLines(lines.map((line) => (line.id === changed.id ? changed : line))),
    drop,
    saveReviewed: save,
    closeReview: close,
    isReviewing,
    problem,
    busy: saving.busy,
  }

  return {
    box,
    undo,
    openReview: () => open(id),
    dismiss: () => change({ lines: [], isDropped: true, problem: null }),
  }
}
