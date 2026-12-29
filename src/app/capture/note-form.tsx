import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { type Note, useDeleteNote, useUpdateNote } from '@/features/capture/notes'
import { holdsSecret } from '@/shared/holds-secret'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Button } from '@/shared/ui/button'
import { EntryForm } from '@/shared/ui/entry-form'
import { FormMessage } from '@/shared/ui/form-message'
import { TextArea } from '@/shared/ui/text-area'
import { addNoteToDraft, LONGEST_NOTE } from './draft'

const text = messages.notes

export function NoteForm({ note, onClose }: { note: Note; onClose: () => void }) {
  const personId = useUserId()
  const navigate = useNavigate()
  const [body, setBody] = useState(note.body)
  const [isBoxFull, setIsBoxFull] = useState(false)
  const updateNote = useUpdateNote()
  const deleteNote = useDeleteNote()

  function save() {
    if (!body.trim()) return text.bodyMissing
    if (holdsSecret(body)) return messages.capture.secret
    return updateNote.mutateAsync({ id: note.id, body: body.trim() })
  }

  function place() {
    const isAdded = addNoteToDraft(personId, {
      id: note.id,
      body: body.trim() || note.body,
    })
    if (!isAdded) return setIsBoxFull(true)
    navigate({ to: '/', replace: true })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={{ question: text.remove, remove: () => deleteNote.mutateAsync(note.id) }}
    >
      <TextArea
        label={text.body}
        value={body}
        maxLength={LONGEST_NOTE}
        onChange={({ target }) => setBody(target.value)}
      />
      <FormMessage problem={isBoxFull ? text.boxFull : null} />
      <Button quiet onClick={place}>
        {text.place}
      </Button>
    </EntryForm>
  )
}
