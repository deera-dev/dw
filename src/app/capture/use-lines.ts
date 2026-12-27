import { useState } from 'react'
import { describeLine } from '@/features/capture/describe-line'
import { findLineProblem } from '@/features/capture/line-problem'
import type { NoteLine } from '@/features/capture/note-line'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useOverlay } from '@/shared/use-overlay'
import { useSaving } from './use-saving'

const text = messages.capture

function describeKept(lines: NoteLine[]): string {
  const [only] = lines
  if (!only || lines.length > 1) return text.savedMany(lines.length)
  const { kind, title, value } = describeLine(only.entry, {
    today: toDateKey(new Date()),
    accountName: undefined,
    category: only.category,
  })
  return text.savedOne(kind, value || title)
}

function describeSaved(lines: NoteLine[]): string {
  const merged = lines.filter(({ record }) => record?.status === 'merged')
  const asked = lines.filter(({ record }) => record?.status === 'needs_review')
  const kept = lines.filter((line) => !merged.includes(line) && !asked.includes(line))
  const others = [
    merged.length > 0 ? text.alreadyRecorded(merged.length) : null,
    asked.length > 0 ? text.askedInMoney(asked.length) : null,
    lines.some(({ record }) => record?.arePricesLost) ? text.receipts.pricesLost : null,
  ]
    .filter(Boolean)
    .join(' ')
  if (kept.length === 0) return others
  return others ? `${describeKept(kept)}. ${others}` : describeKept(kept)
}

type LinesSetup = {
  review: string
  lines: NoteLine[]
  setLines: (lines: NoteLine[]) => void
  onSaved: () => void
  onUndone: () => void
}

export function useLines({ review, lines, setLines, onSaved, onUndone }: LinesSetup) {
  const { overlay, open, close } = useOverlay()
  const saving = useSaving()
  const [saved, setSaved] = useState<NoteLine[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  function begin() {
    setSaved([])
    setNotice(null)
    setProblem(null)
  }

  async function save(checked: NoteLine[], before: NoteLine[] = []) {
    const result = await saving.save(checked)
    const all = [...before, ...result.saved]
    setSaved(all)
    setLines(result.left)
    setProblem(result.problem)
    setNotice(all.length > 0 ? describeSaved(all) : null)
    if (result.problem) return false
    onSaved()
    return true
  }

  async function saveReviewed() {
    const now = new Date()
    const missing = lines.map((line) => findLineProblem(line, now)).find(Boolean)
    if (missing) return setProblem(missing)
    if (await save(lines, saved)) close()
  }

  async function undo() {
    const result = await saving.undo(saved)
    setSaved(result.left)
    setProblem(result.problem)
    setNotice(result.problem ? describeSaved(result.left) : text.undone)
    if (!result.problem) onUndone()
  }

  function drop(id: string) {
    const left = lines.filter((line) => line.id !== id)
    setLines(left)
    if (left.length === 0) close()
  }

  return {
    begin,
    save,
    saveReviewed,
    drop,
    change: (changed: NoteLine) => {
      setProblem(null)
      setLines(lines.map((line) => (line.id === changed.id ? changed : line)))
    },
    openReview: () => open(review),
    closeReview: close,
    isReviewing: overlay === review && lines.length > 0,
    isPartlySaved: saved.length > 0 && lines.length > 0,
    undo: saved.length > 0 ? undo : null,
    lines,
    notice,
    problem,
    clearProblem: () => setProblem(null),
    busy: saving.busy,
    markNotes: saving.markNotes,
  }
}

export type LineBox = Pick<
  ReturnType<typeof useLines>,
  | 'lines'
  | 'change'
  | 'drop'
  | 'saveReviewed'
  | 'closeReview'
  | 'isReviewing'
  | 'problem'
  | 'busy'
>
