import { useState } from 'react'
import { messages } from '@/shared/messages'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import type { ChecklistActions, ChecklistItem } from './checklist'

type ItemFormProps = {
  item: ChecklistItem
  actions: ChecklistActions
  onClose: () => void
}

export function ItemForm({ item, actions, onClose }: ItemFormProps) {
  const [title, setTitle] = useState(item.title)

  function save() {
    if (!title.trim()) return messages.checklist.titleMissing
    return actions.update(item.id, { title: title.trim() })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={{
        question: `${messages.checklist.deleteItem} ${item.title}`,
        remove: () => actions.remove(item.id),
      }}
    >
      <Field
        label={messages.checklist.item}
        autoComplete="off"
        value={title}
        onChange={({ target }) => setTitle(target.value)}
      />
    </EntryForm>
  )
}
