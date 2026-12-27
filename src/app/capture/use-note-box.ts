import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { needsCheck } from '@/features/capture/entry'
import type { NoteLine } from '@/features/capture/note-line'
import { readWish } from '@/features/capture/read-wish'
import { useUserId } from '@/shared/session/session-store'
import { useDraft } from './use-draft'
import { useLines } from './use-lines'
import { useReading } from './use-reading'

export function useNoteBox() {
  const navigate = useNavigate()
  const draft = useDraft(useUserId())
  const reading = useReading(draft.takeIds)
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
  const busy = reading.busy || box.busy

  async function submit() {
    const { text } = draft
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
    const read = await reading.read(text)
    setLines(read.lines)
    const isWaiting = needsCheck(read.lines.map(({ entry }) => entry))
    const isDone = !isWaiting && (await box.save(read.lines, read.reason))
    if (!isDone) box.openReview()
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
