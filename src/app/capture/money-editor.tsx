import { useState } from 'react'
import type { MoneyNote } from '@/features/capture/entry'
import type { NoteLine } from '@/features/capture/note-line'
import type { Account, Transaction } from '@/features/finance/account-balance'
import { CategoryField } from '@/features/finance/category-field'
import { frequentCategories } from '@/features/finance/transaction-list'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Choices } from '@/shared/ui/choices'
import { Field } from '@/shared/ui/field'
import { OpenEditor } from './open-editor'

const SHOWN_CATEGORIES = 6

type MoneyEditorProps = {
  line: NoteLine
  entry: MoneyNote
  accounts: Account[]
  transactions: Transaction[]
  onChange: (line: NoteLine) => void
}

export function MoneyEditor(props: MoneyEditorProps) {
  const { line, entry, accounts, transactions, onChange } = props
  const [isOpen, setIsOpen] = useState(line.accountId === null)
  const type = entry.direction === 'in' ? 'pemasukan' : 'pengeluaran'
  const isCategoryKnown = useState(line.category !== '')[0]
  const category = (
    <CategoryField
      value={line.category}
      suggestions={frequentCategories(transactions, type, SHOWN_CATEGORIES)}
      onChange={(next) => onChange({ ...line, category: next })}
    />
  )

  if (!isOpen) {
    return (
      <>
        {isCategoryKnown ? null : <div className="pt-3">{category}</div>}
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
          onChange({
            ...line,
            entry: { ...entry, amount: Number(target.value.replace(/\D/g, '')) },
          })
        }
      />
      <Field
        label={messages.calendar.date}
        type="date"
        required
        value={entry.date}
        onChange={({ target }) =>
          target.value && onChange({ ...line, entry: { ...entry, date: target.value } })
        }
      />
      {category}
      <Choices
        label={messages.money.account}
        options={accounts.map(({ id, name }) => ({ value: id, label: name }))}
        value={line.accountId}
        onChange={(accountId) => onChange({ ...line, accountId })}
      />
    </div>
  )
}
