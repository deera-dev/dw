import type { ReactNode } from 'react'
import { findMissing, type Missing, withoutDoubts } from '@/features/capture/find-missing'
import { type Doubt, type NoteLine, twinOf } from '@/features/capture/note-line'
import type { Account } from '@/features/finance/account-balance'
import { useCategorySuggestions } from '@/features/finance/use-category-suggestions'
import { formatClock, formatDay, formatRupiah } from '@/shared/format'
import { addDays, toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { type Option, Question } from './question'
import { ReadingQuestions } from './reading-questions'

const text = messages.capture

const AMOUNT_DOUBTS: Doubt[] = ['amount', 'parts']

type LineQuestionsProps = {
  line: NoteLine
  accounts: Account[]
  onAnswer: (line: NoteLine) => void
  onDrop: () => void
  onOther: () => void
}

export function LineQuestions(props: LineQuestionsProps) {
  const { line, accounts, onAnswer, onDrop, onOther } = props
  const { entry, receipt } = line
  const now = new Date()
  const today = toDateKey(now)
  const isIncome = entry.kind === 'money' && entry.direction === 'in'
  const suggested = useCategorySuggestions(isIncome ? 'pemasukan' : 'pengeluaran')
  const categories = isIncome
    ? [...new Set([...suggested, messages.money.salary, messages.money.otherCategory])]
    : suggested
  const missing = findMissing(line, now)
  const other: Option = { label: text.another, choose: onOther }
  const accountOptions = (choose: (id: string) => void, without?: string | null) =>
    accounts
      .filter(({ id }) => id !== without)
      .map(({ id, name }) => ({ label: name, choose: () => choose(id) }))

  const isTimed = entry.kind === 'reminder' || entry.kind === 'errand'
  if (isTimed && missing.length > 0) {
    const times =
      entry.time && entry.otherTime ? [entry.time, entry.otherTime].sort() : []
    const options = times.map((time) => ({
      label: formatClock(time),
      choose: () => onAnswer({ ...line, entry: { ...entry, time, otherTime: null } }),
    }))
    const asked = times.length > 0 ? text.whichTime : text.timePassed
    return <Question asked={asked} options={[...options, other]} />
  }
  if (line.reading && (entry.kind === 'pressure' || entry.kind === 'weight')) {
    return (
      <ReadingQuestions
        line={line}
        measure={entry}
        reading={line.reading}
        onAnswer={onAnswer}
        onOther={onOther}
      />
    )
  }
  if (entry.kind !== 'money') return null

  const isTransfer = entry.direction === 'transfer'
  const days = [...new Set([entry.date, today, addDays(today, -1)])]
  const askAccount = isIncome ? text.askAccountIn : text.askAccount
  const questions: Partial<Record<Missing, ReactNode>> = {
    twin: (
      <Question
        asked={text.askTwin(twinOf(line) ?? '')}
        options={[
          { label: text.isTwin, choose: onDrop },
          {
            label: text.isNotTwin,
            choose: () =>
              onAnswer({
                ...line,
                twin: null,
                receipt: receipt && { ...receipt, twin: null },
              }),
          },
        ]}
      />
    ),
    amount: (
      <Question
        asked={text.askAmount}
        options={[
          ...(receipt?.amounts ?? []).map((amount) => ({
            label: formatRupiah(amount),
            choose: () =>
              onAnswer({
                ...withoutDoubts(line, AMOUNT_DOUBTS),
                entry: { ...entry, amount },
              }),
          })),
          other,
        ]}
      />
    ),
    date: (
      <Question
        asked={text.askDate}
        options={[
          ...days.map((date) => ({
            label: formatDay(date, today),
            choose: () =>
              onAnswer({ ...withoutDoubts(line, ['date']), entry: { ...entry, date } }),
          })),
          other,
        ]}
      />
    ),
    account: (
      <Question
        asked={isTransfer ? text.askFrom : askAccount}
        options={accountOptions((accountId) =>
          onAnswer({ ...withoutDoubts(line, ['account']), accountId }),
        )}
      />
    ),
    toAccount: (
      <Question
        asked={text.askTo}
        options={accountOptions(
          (toAccountId) => onAnswer({ ...line, toAccountId }),
          line.accountId,
        )}
      />
    ),
    category: (
      <Question
        asked={text.askCategory}
        options={[
          ...categories.map((category) => ({
            label: category,
            choose: () => onAnswer({ ...line, category }),
          })),
          other,
        ]}
      />
    ),
  }
  return missing.map((name) => <div key={name}>{questions[name]}</div>)
}
