import { useState } from 'react'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { ACCOUNT_TYPE_OPTIONS, type Account, type AccountType } from './account-balance'
import { toAmount, toAmountText } from './amount-text'
import { countRecordsForAccount } from './api'
import {
  useAddAccount,
  useDeleteAccount,
  useSetAccountBalance,
  useUpdateAccount,
} from './use-finance'

const TYPES = ACCOUNT_TYPE_OPTIONS.map((value) => ({
  value,
  label: messages.money.accountTypes[value],
}))

type AccountFormProps = {
  edited: Account | undefined
  currentBalance: number | null
  onClose: () => void
}

export function AccountForm({ edited, currentBalance, onClose }: AccountFormProps) {
  const userId = useUserId()
  const [name, setName] = useState(edited?.name ?? '')
  const [type, setType] = useState((edited?.type ?? 'bank') as AccountType)
  const [balance, setBalance] = useState<string | null>(null)
  const addAccount = useAddAccount()
  const updateAccount = useUpdateAccount()
  const deleteAccount = useDeleteAccount()
  const setAccountBalance = useSetAccountBalance()

  async function change(id: string) {
    await updateAccount.mutateAsync({ id, patch: { name: name.trim(), type } })
    if (balance && /\d/.test(balance)) {
      await setAccountBalance.mutateAsync({ id, balance: toAmount(balance) })
    }
  }

  function save() {
    if (!name.trim()) return messages.money.accountNameMissing
    if (edited) return change(edited.id)
    return addAccount.mutateAsync({
      created_by: userId,
      owner_id: null,
      name: name.trim(),
      type,
      initial_balance: toAmount(balance ?? ''),
    })
  }

  async function remove(id: string) {
    const count = await countRecordsForAccount(id)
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
        label={messages.money.currentBalance}
        inputMode="numeric"
        autoComplete="off"
        value={balance ?? (currentBalance === null ? '' : formatNumber(currentBalance))}
        onChange={({ target }) => setBalance(toAmountText(target.value))}
      />
      {currentBalance === null ? (
        <p className="text-muted">{messages.money.currentBalanceHint}</p>
      ) : null}
    </EntryForm>
  )
}
