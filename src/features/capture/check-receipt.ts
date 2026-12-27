import { addDays, toDateKey } from '@/shared/local-date'
import type { MoneyNote } from './entry'
import type { Doubt, ReceiptItem } from './note-line'
import type { AnsweredItem, ReceiptAnswer, ReceiptTransaction } from './receipt-answer'

export type ReceiptReading = {
  entry: MoneyNote
  toAccountName: string | null
  category: string
  time: string | null
  doubts: Doubt[]
  amounts: number[]
  items: ReceiptItem[]
}

const MOST_MONEY = 10_000_000_000
const LONGEST_LABEL = 80
const MOST_THINGS = 1000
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

function isAmount(amount: number): boolean {
  return Number.isInteger(amount) && amount > 0 && amount <= MOST_MONEY
}

function sum(parts: number[]): number {
  return parts.reduce((total, part) => total + part, 0)
}

function joinSame(items: ReceiptItem[]): ReceiptItem[] {
  const joined = new Map<string, ReceiptItem>()
  for (const item of items) {
    const key = [item.name.toLowerCase(), item.unit, item.total / item.quantity].join()
    const { quantity, total } = joined.get(key) ?? { quantity: 0, total: 0 }
    joined.set(key, {
      ...item,
      quantity: quantity + item.quantity,
      total: total + item.total,
    })
  }
  return [...joined.values()]
}

function checkItem(item: AnsweredItem, titles: string[]): ReceiptItem[] {
  const { quantity, unit, total } = item
  const name = tidyLabel(item.name)
  const isCount = quantity > 0 && quantity <= MOST_THINGS
  const isWhole = unit === 'kg' || Number.isInteger(quantity)
  const isPrice = total !== null && Number.isInteger(total) && total > 0
  if (!name || !isCount || !isWhole || !isPrice || total > MOST_MONEY) return []
  const listName = titles.find((title) => title === item.listName) ?? null
  return [{ name, listName, quantity, unit, total }]
}

function addUp({ items, parts }: ReceiptTransaction): number | null {
  const prices = items.flatMap(({ total }) => total ?? [])
  if (prices.length < items.length || prices.length + parts.length === 0) return null
  return sum([...prices, ...parts])
}

function findAmounts(transaction: ReceiptTransaction): number[] {
  const { amount, printedTotal } = transaction
  const found = [amount, readPrinted(printedTotal), addUp(transaction)]
  return [...new Set(found)].filter((one): one is number => one !== null && isAmount(one))
}

function checkTransaction(
  transaction: ReceiptTransaction,
  now: Date,
  fallbackLabel: string,
  titles: string[],
): ReceiptReading {
  const { direction, amount, items, unsure } = transaction
  const today = toDateKey(now)
  const isPrinted = readPrinted(transaction.printedTotal) === amount
  const label = tidyLabel(transaction.merchant)
  const date = isDay(transaction.date, today) ? transaction.date : null
  const doubts: Doubt[] = []
  if (!isAmount(amount) || !isPrinted || unsure.includes('amount')) doubts.push('amount')
  else if ((addUp(transaction) ?? amount) !== amount) doubts.push('parts')
  if (!date || unsure.includes('date')) doubts.push('date')
  if (!label || unsure.includes('merchant')) doubts.push('merchant')
  if (unsure.includes('account')) doubts.push('account')
  return {
    entry: {
      kind: 'money',
      direction,
      amount: isAmount(amount) ? amount : 0,
      label: label || fallbackLabel,
      accountName: transaction.account,
      date: date ?? today,
    },
    toAccountName: direction === 'transfer' ? transaction.toAccount : null,
    category: direction === 'transfer' ? '' : (transaction.category ?? ''),
    time: transaction.time && CLOCK.test(transaction.time) ? transaction.time : null,
    doubts,
    amounts: findAmounts(transaction),
    items:
      direction === 'out'
        ? joinSame(items.flatMap((item) => checkItem(item, titles)))
        : [],
  }
}

export function checkReceipt(
  { transactions }: Pick<ReceiptAnswer, 'transactions'>,
  now: Date,
  fallbackLabel: string,
  titles: string[] = [],
) {
  const finished = transactions.filter(({ isFinished }) => isFinished)
  return {
    readings: finished.map((one) => checkTransaction(one, now, fallbackLabel, titles)),
    unfinished: transactions.length - finished.length,
  }
}
