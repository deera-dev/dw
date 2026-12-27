import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { needsCheck } from '@/features/capture/entry'
import type { NoteLine } from '@/features/capture/note-line'
import { readNote } from '@/features/capture/read-note'
import { readWish } from '@/features/capture/read-wish'
import { useUserId } from '@/shared/session/session-store'
import { useChat } from '../chat/use-chat'
import { useDraft } from './use-draft'
import { useLines } from './use-lines'
import { useNoteLines } from './use-note-lines'

export function useNoteBox() {
  const navigate = useNavigate()
  const chat = useChat()
  const draft = useDraft(useUserId())
  const { loadBooks, toLine } = useNoteLines()
  const [isReading, setIsReading] = useState(false)
  const [readText, setReadText] = useState('')
  const [placedNotes, setPlacedNotes] = useState<string[]>([])
  const [lines, setLines] = useState<NoteLine[]>([])
  const box = useLines({
    review: 'note-review',
    lines,
    setLines,
    onSaved: () => {
      setPlacedNotes(draft.noteIds)
      box.markNotes(draft.noteIds, true)
      draft.write('')
    },
    onUndone: () => box.markNotes(placedNotes, false),
  })
  const busy = isReading || box.busy

  async function readLines(text: string): Promise<NoteLine[] | null> {
    setIsReading(true)
    const books = await loadBooks()
    const accountNames = books.accounts.map(({ name }) => name)
    const entries = readNote(text.trim(), { now: new Date(), accountNames })
    setIsReading(false)
    const ids = draft.takeIds(entries?.length ?? 0)
    return entries?.map((entry, index) => toLine(books, entry, ids[index] ?? '')) ?? null
  }

  async function submit() {
    const { text, noteIds } = draft
    if (!text.trim() || busy) return
    if (box.isPartlySaved && text === readText) return box.openReview()
    const wish = readWish(text)
    if (wish) {
      draft.write('')
      return navigate({ to: '/money/ask', search: wish })
    }
    setReadText(text)
    setPlacedNotes([])
    box.begin()
    const read = await readLines(text)
    if (!read) {
      if (chat.send(text, noteIds)) draft.write('')
      return navigate({ to: '/chat' })
    }
    setLines(read)
    const isWaiting = needsCheck(read.map(({ entry }) => entry))
    if (isWaiting || !(await box.save(read))) box.openReview()
  }

  return {
    ...box,
    text: draft.text,
    write: (next: string) => {
      draft.write(next)
      box.clearProblem()
    },
    submit,
    busy,
  }
}
