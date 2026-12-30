import { z } from 'zod'
import { holdsSecret } from '@/shared/holds-secret'

export const LONGEST_NOTE = 500

const draftSchema = z.object({
  text: z.string(),
  ids: z.array(z.uuid()),
  noteIds: z.array(z.string()).default([]),
})

export type Draft = z.infer<typeof draftSchema>

export const EMPTY_DRAFT: Draft = { text: '', ids: [], noteIds: [] }

const keyOf = (personId: string) => `dw-note-draft-${personId}`

export function readDraft(personId: string): Draft {
  try {
    return draftSchema.parse(JSON.parse(localStorage.getItem(keyOf(personId)) ?? ''))
  } catch {
    return EMPTY_DRAFT
  }
}

export function keepDraft(personId: string, draft: Draft) {
  try {
    if (draft.text && !holdsSecret(draft.text))
      localStorage.setItem(keyOf(personId), JSON.stringify(draft))
    else localStorage.removeItem(keyOf(personId))
  } catch {
    return
  }
}

export function addNoteToDraft(
  personId: string,
  note: { id: string; body: string },
): boolean {
  const { text, noteIds } = readDraft(personId)
  if (noteIds.includes(note.id)) return true
  const joined = [text, note.body].filter(Boolean).join('\n')
  if (joined.length > LONGEST_NOTE) return false
  keepDraft(personId, {
    text: joined,
    ids: [],
    noteIds: [...noteIds, note.id],
  })
  return true
}
