import { useState } from 'react'
import { type Draft, EMPTY_DRAFT, keepDraft, readDraft } from './draft'

export function useDraft(personId: string) {
  const [draft, setDraft] = useState(() => readDraft(personId))

  function change(next: Draft) {
    setDraft(next)
    keepDraft(personId, next)
  }

  function takeIds(count: number): string[] {
    const missing = Math.max(0, count - draft.ids.length)
    const ids = [
      ...draft.ids,
      ...Array.from({ length: missing }, () => crypto.randomUUID()),
    ]
    change({ ...draft, ids })
    return ids
  }

  return {
    text: draft.text,
    noteIds: draft.noteIds,
    write: (text: string) =>
      change(text ? { text, ids: [], noteIds: draft.noteIds } : EMPTY_DRAFT),
    takeIds,
  }
}
