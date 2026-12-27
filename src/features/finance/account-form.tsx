import { useState } from 'react'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { ACCOUNT_TYPE_OPTIONS, type Account, type AccountType } from './account-balance'
import { countTransactionsForAccount } from './api'
import { useAddAccount, useDeleteAccount, useUpdateAccount } from './use-finance'

const TYPES = ACCOUNT_TYPE_OPTIONS.map((value) => ({
  value,
  label: messages.money.accountTypes[value],
}))

function readBalance(text: string): string {
  const digits = text.replace(/\D/g, '')
  const sign = text.trim().startsWith('-') ? '-' : ''
  return digits ? `${sign}${formatNumber(Number(digits))}` : sign
}

function toAmount(text: string): number {
  return Number(text.replace(/\./g, '')) || 0
}

export function AccountForm({
  edited,
  onClose,
}: {
  edited: Account | undefined
  onClose: () => void
}) {
  const userId = useUserId()
  const [name, setName] = useState(edited?.name ?? '')
  const [type, setType] = useState((edited?.type ?? 'bank') as AccountType)
  const [balance, setBalance] = useState(
    edited ? formatNumber(edited.initial_balance) : '',
  )
  const addAccount = useAddAccount()
  const updateAccount = useUpdateAccount()
  const deleteAccount = useDeleteAccount()

  function save() {
    if (!name.trim()) return messages.money.accountNameMissing
    const values = { name: name.trim(), type, initial_balance: toAmount(balance) }
    if (edited) return updateAccount.mutateAsync({ id: edited.id, patch: values })
    return addAccount.mutateAsync({ created_by: userId, owner_id: null, ...values })
  }

  async function remove(id: string) {
    const count = await countTransactionsForAccount(id)
    if (count > 0) return messages.money.accountInUseReason(count)
    await deleteAccount.mutateAsync(id)
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: `${messages.money.deleteAccount} ${edited.name}`,
          remove: () => remove(edited.id),
        }
      }
    >
      <Field
        label={messages.money.accountName}
        autoComplete="off"
        value={name}
        onChange={({ target }) => setName(target.value)}
      />
      <Choices
        label={messages.money.accountKind}
        options={TYPES}
        value={type}
        onChange={setType}
      />
      <Field
        label={messages.money.openingBalance}
        inputMode="numeric"
        autoComplete="off"
        value={balance}
        onChange={({ target }) => setBalance(readBalance(target.value))}
      />
    </EntryForm>
  )
}
