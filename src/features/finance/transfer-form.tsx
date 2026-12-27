import { useState } from 'react'
import { formatNumber, formatRupiah } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { queryKeys } from '@/shared/query-keys'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { useSave } from '@/shared/use-save'
import type { Account, Transfer } from './account-balance'
import { toAmount, toAmountText } from './amount-text'
import { insertTransfer, removeTransfer, updateTransfer } from './transfer-api'

const CHANGED = [queryKeys.accountTransfers]

type TransferFormProps = {
  edited: Transfer | undefined
  accounts: Account[]
  onClose: () => void
}

export function TransferForm({ edited, accounts, onClose }: TransferFormProps) {
  const [amount, setAmount] = useState(edited ? formatNumber(edited.amount) : '')
  const [from, setFrom] = useState(edited?.from_account_id ?? null)
  const [to, setTo] = useState(edited?.to_account_id ?? null)
  const [note, setNote] = useState(edited?.description ?? '')
  const addTransfer = useSave(insertTransfer, CHANGED)
  const changeTransfer = useSave(updateTransfer, CHANGED)
  const deleteTransfer = useSave(removeTransfer, CHANGED)
  const options = accounts.map(({ id, name }) => ({ value: id, label: name }))

  function save() {
    if (!(toAmount(amount) > 0)) return messages.money.amountMissing
    if (!from || !to || from === to) return messages.money.transferAccountsMissing
    const values = {
      amount: toAmount(amount),
      from_account_id: from,
      to_account_id: to,
      description: note.trim() || null,
    }
    if (edited) return changeTransfer.mutateAsync({ id: edited.id, patch: values })
    return addTransfer.mutateAsync({ ...values, transfer_date: toDateKey(new Date()) })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: `${messages.money.deleteTransfer} ${formatRupiah(edited.amount)}`,
          remove: () => deleteTransfer.mutateAsync(edited.id),
        }
      }
    >
      <Field
        label={messages.money.amount}
        inputMode="numeric"
        autoComplete="off"
        value={amount}
        onChange={({ target }) => setAmount(toAmountText(target.value.replace('-', '')))}
      />
      <Choices
        label={messages.money.fromAccount}
        options={options}
        value={from}
        onChange={setFrom}
      />
      <Choices
        label={messages.money.toAccount}
        options={options}
        value={to}
        onChange={setTo}
      />
      <Field
        label={messages.money.note}
        autoComplete="off"
        value={note}
        onChange={({ target }) => setNote(target.value)}
      />
    </EntryForm>
  )
}
