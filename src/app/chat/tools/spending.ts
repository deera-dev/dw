import type { Transaction } from '@/features/finance/account-balance'
import { dateOf } from '@/features/finance/transaction-list'
import { addDays, addMonths, daysBetween } from '@/shared/local-date'
import { messages } from '@/shared/messages'

type Period = { from: string; to: string }
type Sums = Map<string, { name: string; amount: number }>

export type Compared = { name: string; spent: number; usual: number | null }

const PERIODS_BEFORE = 4
const WEEK = 7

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

function sumByCategory(spent: Transaction[], { from, to }: Period): Sums {
  const sums: Sums = new Map()
  for (const transaction of spent) {
    const day = dateOf(transaction)
    if (day < from || day > to) continue
    const name = transaction.category.trim() || messages.money.otherCategory
    const known = sums.get(name.toLowerCase())
    sums.set(name.toLowerCase(), {
      name: known?.name ?? name,
      amount: (known?.amount ?? 0) + transaction.amount,
    })
  }
  return sums
}

function total(amounts: number[]): number {
  return amounts.reduce((sum, amount) => sum + amount, 0)
}

const totalOf = (sums: Sums) => total([...sums.values()].map(({ amount }) => amount))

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

  const compare = (name: string, amount: number, amounts: number[]): Compared => ({
    name,
    spent: amount,
    usual: before.length > 0 ? Math.round(total(amounts) / before.length) : null,
  })

  return {
    ...period,
    periodsBefore: before.length,
    total: compare('', totalOf(now), before.map(totalOf)),
    categories: [...now]
      .toSorted(([, a], [, b]) => b.amount - a.amount)
      .map(([key, { name, amount }]) =>
        compare(
          name,
          amount,
          before.map((sums) => sums.get(key)?.amount ?? 0),
        ),
      ),
  }
}
