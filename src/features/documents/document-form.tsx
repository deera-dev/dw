import { useState } from 'react'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { QuickPicks } from '@/shared/ui/quick-picks'
import { usePeople } from '@/shared/use-people'
import { findProblem, type HouseholdDocument, isShared } from './document'
import { PagePicker } from './page-picker'
import { type Page, useRemoveDocument, useSaveDocument } from './use-documents'

const text = messages.documents
const SHARED = 'shared'
const COMMON = [...text.common.own, ...text.common.shared]

type DocumentFormProps = {
  edited: HouseholdDocument | undefined
  onClose: () => void
}

export function DocumentForm({ edited, onClose }: DocumentFormProps) {
  const userId = useUserId()
  const people = usePeople()
  const saveDocument = useSaveDocument()
  const removeDocument = useRemoveDocument()
  const [id] = useState(() => edited?.id ?? crypto.randomUUID())
  const [title, setTitle] = useState(edited?.title ?? '')
  const [chosenOwner, setChosenOwner] = useState(
    edited ? (edited.owner_id ?? SHARED) : null,
  )
  const [pages, setPages] = useState<Page[]>(
    () => edited?.paths.map((path) => ({ key: path, path })) ?? [],
  )
  const owner = chosenOwner ?? (isShared(title.trim()) ? SHARED : userId)

  function save() {
    const problem = findProblem(title, pages.length)
    if (problem) return problem
    return saveDocument.mutateAsync({
      id,
      title: title.trim(),
      ownerId: owner === SHARED ? null : owner,
      pages,
      edited,
    })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: text.removeQuestion(edited.title),
          remove: () => removeDocument.mutateAsync(edited),
        }
      }
    >
      <PagePicker pages={pages} onChange={setPages} />
      <Field
        label={text.name}
        autoComplete="off"
        value={title}
        onChange={({ target }) => setTitle(target.value)}
      />
      {title ? null : (
        <QuickPicks label={text.usual} options={COMMON} onPick={setTitle} />
      )}
      <Choices
        label={text.owner}
        options={[
          ...people.map(({ id: value, name }) => ({ value, label: name })),
          { value: SHARED, label: text.shared },
        ]}
        value={owner}
        onChange={setChosenOwner}
      />
    </EntryForm>
  )
}
