import { addDays, toDateKey } from '@/shared/local-date'
import type { MoneyNote } from './entry'
import type { Doubt } from './note-line'
import type { ReceiptAnswer, ReceiptTransaction } from './receipt-answer'

export type ReceiptReading = {
  entry: MoneyNote
  toAccountName: string | null
  category: string
  time: string | null
  doubts: Doubt[]
}

const MOST_MONEY = 10_000_000_000
const LONGEST_LABEL = 80
const YEAR = 366
const CLOCK = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const WRITTEN_AMOUNT = /\d[\d.,\s]*/
const CENTS = /[.,]\d{2}$/
const NUMBER_LIKE = /(?:[\dxX*•#-]\s?){5,}/g

export function readPrinted(text: string): number | null {
  const [written] = WRITTEN_AMOUNT.exec(text) ?? []
  const digits = written?.trim().replace(CENTS, '').replace(/\D/g, '')
  return digits ? Number(digits) : null
}

export function tidyLabel(text: string | null): string {
  return (text ?? '')
    .replace(NUMBER_LIKE, (found) => (/[\d*•]/.test(found) ? ' ' : found))
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LONGEST_LABEL)
}

function isDay(date: string | null, today: string): date is string {
  if (!date || date > today || date < addDays(today, -YEAR)) return false
  const time = Date.parse(`${date}T00:00:00Z`)
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === date
}

function sum(parts: number[]): number {
  return parts.reduce((total, part) => total + part, 0)
}

function checkTransaction(
  transaction: ReceiptTransaction,
  now: Date,
  fallbackLabel: string,
): ReceiptReading {
  const { direction, amount, parts, unsure } = transaction
  const today = toDateKey(now)
  const isAmount = Number.isInteger(amount) && amount > 0 && amount <= MOST_MONEY
  const isPrinted = readPrinted(transaction.printedTotal) === amount
  const label = tidyLabel(transaction.merchant)
  const date = isDay(transaction.date, today) ? transaction.date : null
  const doubts: Doubt[] = []
  if (!isAmount || !isPrinted || unsure.includes('amount')) doubts.push('amount')
  else if (parts.length > 0 && sum(parts) !== amount) doubts.push('parts')
  if (!date || unsure.includes('date')) doubts.push('date')
  if (!label || unsure.includes('merchant')) doubts.push('merchant')
  if (unsure.includes('account')) doubts.push('account')
  return {
    entry: {
      kind: 'money',
      direction,
      amount: isAmount ? amount : 0,
      label: label || fallbackLabel,
      accountName: transaction.account,
      date: date ?? today,
    },
    toAccountName: direction === 'transfer' ? transaction.toAccount : null,
    category: direction === 'transfer' ? '' : (transaction.category ?? ''),
    time: transaction.time && CLOCK.test(transaction.time) ? transaction.time : null,
    doubts,
  }
}

export function checkReceipt(
  { transactions }: ReceiptAnswer,
  now: Date,
  fallbackLabel: string,
) {
  const finished = transactions.filter(({ isFinished }) => isFinished)
  return {
    readings: finished.map((one) => checkTransaction(one, now, fallbackLabel)),
    unfinished: transactions.length - finished.length,
  }
}
