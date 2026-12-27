import type { MoneyNote } from '@/features/capture/entry'
import { withoutDoubts } from '@/features/capture/find-missing'
import type { Doubt, NoteLine } from '@/features/capture/note-line'
import type { Account } from '@/features/finance/account-balance'
import { CategoryField } from '@/features/finance/category-field'
import { useCategorySuggestions } from '@/features/finance/use-category-suggestions'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Choices } from '@/shared/ui/choices'
import { Field } from '@/shared/ui/field'

const AMOUNT_DOUBTS: Doubt[] = ['amount', 'parts']

type MoneyEditorProps = {
  line: NoteLine
  entry: MoneyNote
  accounts: Account[]
  onChange: (line: NoteLine) => void
}

export function MoneyEditor({ line, entry, accounts, onChange }: MoneyEditorProps) {
  const isTransfer = entry.direction === 'transfer'
  const suggestions = useCategorySuggestions(
    entry.direction === 'in' ? 'pemasukan' : 'pengeluaran',
  )
  const options = accounts.map(({ id, name }) => ({ value: id, label: name }))
  const change = (patch: Partial<MoneyNote>, settled: Doubt[]) =>
    onChange({ ...withoutDoubts(line, settled), entry: { ...entry, ...patch } })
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
      {isTransfer ? null : (
        <CategoryField
          value={line.category}
          suggestions={suggestions}
          onChange={(category) => onChange({ ...line, category })}
        />
      )}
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
