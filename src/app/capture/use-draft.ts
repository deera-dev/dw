import { useState } from 'react'
import { z } from 'zod'

const draftSchema = z.object({ text: z.string(), ids: z.array(z.uuid()) })

type Draft = z.infer<typeof draftSchema>

const EMPTY: Draft = { text: '', ids: [] }

function read(key: string): Draft {
  try {
    return draftSchema.parse(JSON.parse(localStorage.getItem(key) ?? ''))
  } catch {
    return EMPTY
  }
}

function keep(key: string, draft: Draft) {
  try {
    if (draft.text) localStorage.setItem(key, JSON.stringify(draft))
    else localStorage.removeItem(key)
  } catch {
    return
  }
}

export function useDraft(personId: string) {
  const key = `dw-note-draft-${personId}`
  const [draft, setDraft] = useState(() => read(key))

  function change(next: Draft) {
    setDraft(next)
    keep(key, next)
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
    write: (text: string) => change({ text, ids: [] }),
    clear: () => change(EMPTY),
    takeIds,
  }
}
