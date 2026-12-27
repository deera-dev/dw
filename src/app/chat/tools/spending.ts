import type { Transaction } from '@/features/finance/account-balance'
import { dateOf } from '@/features/finance/transaction-list'
import { formatRupiah } from '@/shared/format'
import { addDays, addMonths, daysBetween } from '@/shared/local-date'
import { messages } from '@/shared/messages'

type Period = { from: string; to: string }

const PERIODS_BEFORE = 4
const WEEK = 7
const MOST_CATEGORIES = 10

function earlierPeriods({ from, to }: Period, lastDay: string): Period[] {
  const isMonth = from.endsWith('-01') && lastDay.startsWith(from.slice(0, 7))
  const days = daysBetween(from, to)
  const step = Math.ceil((daysBetween(from, lastDay) + 1) / WEEK) * WEEK
  return Array.from({ length: PERIODS_BEFORE }, (_, index) => {
    if (!isMonth) {
      const start = addDays(from, -step * (index + 1))
      return { from: start, to: addDays(start, days) }
    }
    const month = addMonths(from.slice(0, 7), -(index + 1))
    const nextMonth = `${addMonths(month, 1)}-01`
    const end = addDays(`${month}-01`, days)
    return { from: `${month}-01`, to: end < nextMonth ? end : addDays(nextMonth, -1) }
  })
}

function sumByCategory(
  spent: Transaction[],
  { from, to }: Period,
): Map<string, { name: string; amount: number }> {
  const sums = new Map<string, { name: string; amount: number }>()
  for (const transaction of spent) {
    const day = dateOf(transaction)
    if (day < from || day > to) continue
    const name = transaction.category.trim() || messages.money.otherCategory
    const key = name.toLowerCase()
    const before = sums.get(key)?.amount ?? 0
    sums.set(key, {
      name: sums.get(key)?.name ?? name,
      amount: before + transaction.amount,
    })
  }
  return sums
}

function describeDifference(amount: number, usual: number): string {
  if (amount === usual) return 'sama'
  const word = amount > usual ? 'lebih' : 'kurang'
  return `${word} ${formatRupiah(Math.abs(amount - usual))}`
}

function total(amounts: number[]): number {
  return amounts.reduce((sum, amount) => sum + amount, 0)
}

export function compareSpending(
  transactions: Transaction[],
  asked: Period,
  today: string,
) {
  const period = { from: asked.from, to: asked.to < today ? asked.to : today }
  const spent = transactions.filter(({ type }) => type === 'pengeluaran')
  const firstDay = transactions.map(dateOf).toSorted()[0] ?? today
  const before = earlierPeriods(period, asked.to)
    .filter(({ from }) => from >= firstDay)
    .map((earlier) => sumByCategory(spent, earlier))
  const now = sumByCategory(spent, period)

  function compare(amount: number, amountsBefore: number[]) {
    if (before.length === 0) return { spent: formatRupiah(amount) }
    const usual = Math.round(total(amountsBefore) / before.length)
    return {
      spent: formatRupiah(amount),
      usual: formatRupiah(usual),
      difference: describeDifference(amount, usual),
    }
  }

  return {
    ...period,
    comparedWith: `${before.length} earlier periods of the same length`,
    total: compare(
      total([...now.values()].map(({ amount }) => amount)),
      before.map((sums) => total([...sums.values()].map(({ amount }) => amount))),
    ),
    categories: [...now]
      .toSorted(([, a], [, b]) => b.amount - a.amount)
      .slice(0, MOST_CATEGORIES)
      .map(([key, { name, amount }]) => ({
        category: name,
        ...compare(
          amount,
          before.map((sums) => sums.get(key)?.amount ?? 0),
        ),
      })),
  }
}
