import { NOT_CHOSEN } from '../../use-category-suggestions'
import { dayOf, type Period } from './periods'

type Spending = {
  type: string
  amount: number
  category: string
  transaction_date: string
}

export type Usual = {
  category: string
  amount: number
  spentNow: number
  dueDay: number | null
}

const SAME_AMOUNT = 0.25
const SAME_DAY = 5
const FEWEST_PAYMENTS = 2

export const toKey = (category: string) => category.trim().toLowerCase()

export function median(values: number[]): number {
  const sorted = values.toSorted((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const upper = sorted[middle] ?? 0
  return sorted.length % 2 ? upper : ((sorted[middle - 1] ?? 0) + upper) / 2
}

const sum = (rows: Spending[]) => rows.reduce((total, { amount }) => total + amount, 0)

function dueDayOf(perPeriod: Spending[][]): number | null {
  if (perPeriod.length < FEWEST_PAYMENTS) return null
  if (perPeriod.some((rows) => rows.length !== 1)) return null
  const payments = perPeriod.flat()
  const usual = median(payments.map(({ amount }) => amount))
  const days = payments.map((payment) => Number(dayOf(payment).slice(8)))
  const isSteady =
    payments.every(({ amount }) => Math.abs(amount - usual) <= usual * SAME_AMOUNT) &&
    Math.max(...days) - Math.min(...days) <= SAME_DAY
  return isSteady ? Math.round(median(days)) : null
}

export function usualSpending(
  transactions: Spending[],
  periods: Period[],
  now: Period,
): Usual[] {
  const groups = new Map<string, Spending[]>()
  for (const row of transactions) {
    if (row.type !== 'pengeluaran' || row.category === NOT_CHOSEN) continue
    const key = toKey(row.category)
    if (key) groups.set(key, [...(groups.get(key) ?? []), row])
  }
  const within = (rows: Spending[], { startsOn, endsOn }: Period) =>
    rows.filter((row) => dayOf(row) >= startsOn && dayOf(row) <= endsOn)

  return [...groups.values()].map((rows) => {
    const perPeriod = periods.map((period) => within(rows, period))
    return {
      category: rows[0]?.category.trim() ?? '',
      amount: median(perPeriod.map(sum)),
      spentNow: sum(within(rows, now)),
      dueDay: dueDayOf(perPeriod),
    }
  })
}
