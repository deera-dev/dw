import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Button } from '@/shared/ui/button'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { FormMessage } from '@/shared/ui/form-message'
import { QuickPicks } from '@/shared/ui/quick-picks'
import { canPickContact, pickContact } from './phone-contact'
import { useAddContact, useDeleteContact, useUpdateContact } from './use-pregnancy'

const text = messages.pregnancy
const FEWEST_DIGITS = 3

type ContactFormProps = {
  edited: Tables<'pregnancy_emergency_contacts'> | undefined
  onClose: () => void
}

export function ContactForm({ edited, onClose }: ContactFormProps) {
  const userId = useUserId()
  const [name, setName] = useState(edited?.name ?? '')
  const [role, setRole] = useState(edited?.role ?? '')
  const [phone, setPhone] = useState(edited?.phone ?? '')
  const [problem, setProblem] = useState<string | null>(null)
  const addContact = useAddContact()
  const updateContact = useUpdateContact()
  const deleteContact = useDeleteContact()

  function save() {
    if (!name.trim()) return text.contactNameMissing
    if (phone.replace(/\D/g, '').length < FEWEST_DIGITS) return text.phoneWrong
    const values = {
      name: name.trim(),
      role: role.trim() || null,
      phone: phone.trim(),
    }
    if (edited) return updateContact.mutateAsync({ id: edited.id, patch: values })
    return addContact.mutateAsync({ ...values, created_by: userId })
  }

  async function fillFromPhone() {
    setProblem(null)
    try {
      const contact = await pickContact()
      if (!contact) return
      setName(contact.name)
      setPhone(contact.phone)
    } catch {
      setProblem(text.phoneUnreadable)
    }
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: `${text.deleteContact} ${edited.name}`,
          remove: () => deleteContact.mutateAsync(edited.id),
        }
      }
    >
      {canPickContact() && !edited ? (
        <Button quiet className="bg-raised" onClick={fillFromPhone}>
          {text.fromPhone}
        </Button>
      ) : null}
      <FormMessage problem={problem} />
      <Field
        label={text.contactName}
        autoComplete="off"
        value={name}
        onChange={({ target }) => setName(target.value)}
      />
      <Field
        label={text.contactRole}
        autoComplete="off"
        value={role}
        onChange={({ target }) => setRole(target.value)}
      />
      <QuickPicks
        label={text.contactRolePicks}
        options={role ? [] : text.contactRoles}
        onPick={setRole}
      />
      <Field
        type="tel"
        label={text.phone}
        autoComplete="off"
        value={phone}
        onChange={({ target }) => setPhone(target.value)}
      />
    </EntryForm>
  )
}
