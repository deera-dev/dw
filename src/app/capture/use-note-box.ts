import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { describeLine } from '@/features/capture/describe-line'
import { needsCheck } from '@/features/capture/entry'
import { findLineProblem } from '@/features/capture/line-problem'
import type { NoteLine } from '@/features/capture/note-line'
import { readNote } from '@/features/capture/read-note'
import { readWish } from '@/features/capture/read-wish'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { useOverlay } from '@/shared/use-overlay'
import { useDraft } from './use-draft'
import { useNoteLines } from './use-note-lines'
import { useSaving } from './use-saving'

const REVIEW = 'note-review'

function describeSaved(lines: NoteLine[]): string {
  const [only] = lines
  if (!only || lines.length > 1) return messages.capture.savedMany(lines.length)
  const { kind, value } = describeLine(only.entry, {
    today: toDateKey(new Date()),
    accountName: undefined,
    category: only.category,
  })
  return messages.capture.savedOne(kind, value)
}

export function useNoteBox() {
  const { overlay, open, close } = useOverlay()
  const navigate = useNavigate()
  const { accounts, transactions, loadBooks, toLine } = useNoteLines()
  const [isReading, setIsReading] = useState(false)
  const saving = useSaving()
  const draft = useDraft(useUserId())
  const [readText, setReadText] = useState('')
  const [lines, setLines] = useState<NoteLine[]>([])
  const [saved, setSaved] = useState<NoteLine[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  async function save(checked: NoteLine[], before: NoteLine[] = []) {
    const result = await saving.save(checked)
    const all = [...before, ...result.saved]
    setSaved(all)
    setLines(result.left)
    setProblem(result.problem)
    setNotice(all.length > 0 ? describeSaved(all) : null)
    if (!result.problem) draft.clear()
    return result.problem === null
  }

  async function submit() {
    const { text } = draft
    if (!text.trim() || isReading || saving.busy) return
    const isPartlySaved = saved.length > 0 && lines.length > 0 && text === readText
    if (isPartlySaved) return open(REVIEW)
    const wish = readWish(text)
    if (wish) {
      draft.clear()
      return navigate({ to: '/money/ask', search: wish })
    }
    setReadText(text)
    setSaved([])
    setNotice(null)
    setProblem(null)
    setIsReading(true)
    const books = await loadBooks()
    setIsReading(false)
    const entries = readNote(text, {
      now: new Date(),
      accountNames: books.accounts.map(({ name }) => name),
    })
    if (!entries) return setProblem(messages.capture.unclear)
    const ids = draft.takeIds(entries.length)
    const read = entries.map((entry, index) => toLine(books, entry, ids[index] ?? ''))
    setLines(read)
    const isDone = !needsCheck(entries) && (await save(read))
    if (!isDone) open(REVIEW)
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
    busy: isReading || saving.busy,
    accounts,
    transactions,
  }
}
