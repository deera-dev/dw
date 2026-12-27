import { type FormEvent, useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Button } from '@/shared/ui/button'
import { Choices } from '@/shared/ui/choices'
import { Field } from '@/shared/ui/field'
import { FormMessage } from '@/shared/ui/form-message'
import { RemoveButton } from '@/shared/ui/remove-button'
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
  const [problem, setProblem] = useState<string | null>(null)
  const addAccount = useAddAccount()
  const updateAccount = useUpdateAccount()
  const deleteAccount = useDeleteAccount()

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!userId) return
    if (!name.trim()) return setProblem(messages.money.accountNameMissing)
    const values = { name: name.trim(), type, initial_balance: toAmount(balance) }
    try {
      if (edited) await updateAccount.mutateAsync({ id: edited.id, patch: values })
      else await addAccount.mutateAsync({ created_by: userId, owner_id: null, ...values })
      onClose()
    } catch (error) {
      setProblem(`${messages.errors.notSaved}. ${describeError(error)}`)
    }
  }

  async function remove(id: string) {
    try {
      const count = await countTransactionsForAccount(id)
      if (count > 0) return setProblem(messages.money.accountInUseReason(count))
      await deleteAccount.mutateAsync(id)
      onClose()
    } catch (error) {
      setProblem(`${messages.errors.notRemoved}. ${describeError(error)}`)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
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
      <FormMessage problem={problem} />
      <div className="flex flex-col gap-1">
        <Button type="submit" busy={addAccount.isPending || updateAccount.isPending}>
          {messages.actions.save}
        </Button>
        {edited ? (
          <RemoveButton
            question={`${messages.money.deleteAccount} ${edited.name}`}
            busy={deleteAccount.isPending}
            onRemove={() => remove(edited.id)}
          />
        ) : null}
        <Button quiet onClick={onClose}>
          {messages.actions.cancel}
        </Button>
      </div>
    </form>
  )
}
