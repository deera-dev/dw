import { useState } from 'react'
import { findMissing } from '@/features/capture/find-missing'
import { findLineProblem } from '@/features/capture/line-problem'
import type { NoteLine } from '@/features/capture/note-line'
import { useOverlay } from '@/shared/use-overlay'
import { type LinesStore, renewLine } from './lines-state'
import { useSaving } from './use-saving'

type LinesSetup = {
  review: string
  store: LinesStore
  onSaved: () => void
  onUndone: () => void
}

const isClear = (line: NoteLine) => findMissing(line, new Date()).length === 0

function replace(lines: NoteLine[], changed: NoteLine): NoteLine[] {
  return lines.map((line) => (line.id === changed.id ? changed : line))
}

export function useLines({ review, store, onSaved, onUndone }: LinesSetup) {
  const { state, read, change } = store
  const { overlay, open, close } = useOverlay()
  const saving = useSaving()
  const [renewed, setChanging] = useState<NoteLine[] | null>(null)
  const [edited, setEdited] = useState<string[]>([])
  const [isUndone, setIsUndone] = useState(false)
  const changing = overlay === review ? renewed : null
  const lines = changing ?? state.lines

  const closeReview = () => {
    if (overlay === review) close()
  }

  function begin() {
    setIsUndone(false)
    change({ saved: [], problem: null })
  }

  async function save(chosen: NoteLine[]): Promise<boolean> {
    if (chosen.length === 0) return read().lines.length === 0
    const result = await saving.save(chosen)
    const ids = new Set(result.saved.map(({ id }) => id))
    const left = read().lines.filter(({ id }) => !ids.has(id))
    const saved = [...read().saved, ...result.saved]
    change({ lines: left, saved, problem: result.problem })
    if (result.problem || left.length > 0) return false
    onSaved()
    return true
  }

  const settle = () => save(read().lines.filter(isClear))

  function openReview() {
    setChanging(null)
    setEdited([])
    open(review)
  }

  function startChanging() {
    const again = read().saved.map(renewLine)
    setChanging(again)
    setEdited(again.map(({ id }) => id))
    change({ problem: null })
    open(review)
  }

  function edit(line: NoteLine) {
    if (changing) setChanging(replace(changing, line))
    else change({ lines: replace(read().lines, line), problem: null })
  }

  async function answer(line: NoteLine) {
    edit(line)
    if (!isClear(line) || edited.includes(line.id)) return
    if (await save([line])) closeReview()
  }

  async function takeBack(): Promise<boolean> {
    const result = await saving.undo(read().saved)
    change({ saved: result.left, problem: result.problem })
    return !result.problem
  }

  async function swap(next: NoteLine[]): Promise<boolean> {
    if (!(await takeBack())) return false
    change({ lines: [...read().lines, ...next] })
    setChanging(null)
    return save(next)
  }

  async function saveReviewed() {
    const ready = lines.filter((line) => edited.includes(line.id) || isClear(line))
    const now = new Date()
    const problem = ready.map((line) => findLineProblem(line, now)).find(Boolean)
    if (problem) return change({ problem })
    const isSaved = changing ? await swap(changing) : await save(ready)
    if (isSaved) closeReview()
  }

  async function undo() {
    if (!(await takeBack())) return
    setIsUndone(true)
    onUndone()
  }

  function drop(id: string) {
    const left = lines.filter((line) => line.id !== id)
    if (changing) return setChanging(left)
    change({ lines: left, problem: null })
    if (left.length === 0) closeReview()
  }

  return {
    begin,
    settle,
    answer,
    change: edit,
    drop,
    saveReviewed,
    openReview,
    startChanging,
    closeReview,
    startEditing: (id: string) => setEdited([...edited, id]),
    isEdited: (id: string) => edited.includes(id),
    isChanging: changing !== null,
    isReviewing: overlay === review && lines.length > 0,
    isReady: lines.some((line) => edited.includes(line.id) || isClear(line)),
    swapSaved: (next: NoteLine[]) => swap(next.map(renewLine)),
    undo,
    isUndone,
    lines,
    waiting: state.lines.length,
    saved: state.saved,
    problem: state.problem,
    busy: saving.busy,
    markNotes: saving.markNotes,
  }
}

export type LineBox = Pick<
  ReturnType<typeof useLines>,
  | 'lines'
  | 'answer'
  | 'change'
  | 'drop'
  | 'startEditing'
  | 'isEdited'
  | 'isChanging'
  | 'isReady'
  | 'saveReviewed'
  | 'problem'
  | 'busy'
>
