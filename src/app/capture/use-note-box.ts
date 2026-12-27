import { useState } from 'react'
import { describeLine } from '@/features/capture/describe-line'
import { needsCheck } from '@/features/capture/entry'
import { findLineProblem } from '@/features/capture/line-problem'
import type { NoteLine } from '@/features/capture/note-line'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { useOverlay } from '@/shared/use-overlay'
import { useDraft } from './use-draft'
import { useReading } from './use-reading'
import { useSaving } from './use-saving'

const REVIEW = 'note-review'

function describeSaved(lines: NoteLine[]): string {
  const [only] = lines
  if (!only || lines.length > 1) return messages.capture.savedMany(lines.length)
  const { kind, title, value } = describeLine(only.entry, {
    today: toDateKey(new Date()),
    accountName: undefined,
    category: only.category,
  })
  return messages.capture.savedOne(kind, value || title)
}

export function useNoteBox() {
  const { overlay, open, close } = useOverlay()
  const saving = useSaving()
  const draft = useDraft(useUserId())
  const reading = useReading(draft.takeIds)
  const [leftOver, setLeftOver] = useState('')
  const [readText, setReadText] = useState('')
  const [lines, setLines] = useState<NoteLine[]>([])
  const [saved, setSaved] = useState<NoteLine[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  async function save(checked: NoteLine[], rest: string, before: NoteLine[] = []) {
    const result = await saving.save(checked)
    const all = [...before, ...result.saved]
    setSaved(all)
    setLines(result.left)
    setProblem(result.problem ?? (rest ? messages.capture.unclear : null))
    setNotice(all.length > 0 ? describeSaved(all) : null)
    if (!result.problem) draft.write(rest)
    return result.problem === null
  }

  async function submit() {
    const { text } = draft
    if (!text.trim() || reading.busy || saving.busy) return
    const isPartlySaved = saved.length > 0 && lines.length > 0 && text === readText
    if (isPartlySaved) return open(REVIEW)
    setReadText(text)
    setSaved([])
    setNotice(null)
    setProblem(null)
    const read = await reading.read(text)
    if (read.problem) return setProblem(read.problem)
    setLines(read.lines)
    setLeftOver(read.leftOver)
    const isWaiting = needsCheck(read.lines.map(({ entry }) => entry))
    const isDone = !isWaiting && (await save(read.lines, read.leftOver))
    if (!isDone) open(REVIEW)
  }

  async function saveReviewed() {
    const now = new Date()
    const missing = lines.map((line) => findLineProblem(line, now)).find(Boolean)
    if (missing) return setProblem(missing)
    if (await save(lines, leftOver, saved)) close()
  }

  async function undo() {
    const result = await saving.undo(saved)
    setSaved(result.left)
    setProblem(result.problem)
    setNotice(result.problem ? describeSaved(result.left) : messages.capture.undone)
  }

  function drop(id: string) {
    const left = lines.filter((line) => line.id !== id)
    setLines(left)
    if (left.length === 0) close()
  }

  return {
    text: draft.text,
    write: (next: string) => {
      draft.write(next)
      setProblem(null)
    },
    submit,
    lines,
    change: (changed: NoteLine) =>
      setLines(lines.map((line) => (line.id === changed.id ? changed : line))),
    drop,
    saveReviewed,
    closeReview: close,
    isReviewing: overlay === REVIEW && lines.length > 0,
    notice,
    problem,
    undo: saved.length > 0 ? undo : null,
    busy: reading.busy || saving.busy,
    leftOver,
    accounts: reading.accounts,
    transactions: reading.transactions,
  }
}
