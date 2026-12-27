import { useState } from 'react'
import type { MoneyNote } from '@/features/capture/entry'
import type { Doubt, NoteLine } from '@/features/capture/note-line'
import type { Account } from '@/features/finance/account-balance'
import { CategoryField } from '@/features/finance/category-field'
import { useCategorySuggestions } from '@/features/finance/use-category-suggestions'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Choices } from '@/shared/ui/choices'
import { Field } from '@/shared/ui/field'
import { OpenEditor } from './open-editor'

const AMOUNT_DOUBTS: Doubt[] = ['amount', 'parts']

type MoneyEditorProps = {
  line: NoteLine
  entry: MoneyNote
  accounts: Account[]
  onChange: (line: NoteLine) => void
}

function withoutDoubts(line: NoteLine, settled: Doubt[]): NoteLine {
  if (!line.receipt) return line
  const doubts = line.receipt.doubts.filter((doubt) => !settled.includes(doubt))
  return { ...line, receipt: { ...line.receipt, doubts } }
}

function needsLook({ entry, accountId, toAccountId, receipt }: NoteLine): boolean {
  if (!accountId || (receipt && receipt.doubts.length > 0)) return true
  return entry.kind === 'money' && entry.direction === 'transfer' && !toAccountId
}

export function MoneyEditor({ line, entry, accounts, onChange }: MoneyEditorProps) {
  const [isOpen, setIsOpen] = useState(() => needsLook(line))
  const [isCategoryKnown] = useState(line.category !== '')
  const isTransfer = entry.direction === 'transfer'
  const suggestions = useCategorySuggestions(
    entry.direction === 'in' ? 'pemasukan' : 'pengeluaran',
  )
  const options = accounts.map(({ id, name }) => ({ value: id, label: name }))
  const change = (patch: Partial<MoneyNote>, settled: Doubt[]) =>
    onChange({ ...withoutDoubts(line, settled), entry: { ...entry, ...patch } })
  const category = isTransfer ? null : (
    <CategoryField
      value={line.category}
      suggestions={suggestions}
      onChange={(next) => onChange({ ...line, category: next })}
    />
  )

  if (!isOpen) {
    return (
      <>
        {isCategoryKnown || isTransfer ? null : <div className="pt-3">{category}</div>}
        <OpenEditor title={entry.label} onOpen={() => setIsOpen(true)} />
      </>
    )
  }
  return (
    <div className="flex flex-col gap-4 py-3">
      <Field
        label={messages.money.amount}
        inputMode="numeric"
        autoComplete="off"
        value={entry.amount ? formatNumber(entry.amount) : ''}
        onChange={({ target }) =>
          change({ amount: Number(target.value.replace(/\D/g, '')) }, AMOUNT_DOUBTS)
        }
      />
      <Choices
        label={isTransfer ? messages.money.fromAccount : messages.money.account}
        options={options}
        value={line.accountId}
        onChange={(accountId) =>
          onChange({ ...withoutDoubts(line, ['account']), accountId })
        }
      />
      {isTransfer ? (
        <Choices
          label={messages.money.toAccount}
          options={options}
          value={line.toAccountId}
          onChange={(toAccountId) => onChange({ ...line, toAccountId })}
        />
      ) : null}
      {category}
      <Field
        label={messages.money.note}
        autoComplete="off"
        value={entry.label}
        onChange={({ target }) => change({ label: target.value }, ['merchant'])}
      />
      <Field
        label={messages.calendar.date}
        type="date"
        required
        value={entry.date}
        onChange={({ target }) =>
          target.value && change({ date: target.value }, ['date'])
        }
      />
    </div>
  )
}
