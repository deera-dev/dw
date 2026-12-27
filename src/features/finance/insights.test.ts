import { afterEach, expect, test, vi } from 'vitest'
import { computeFinanceInsight } from './insights'

function expense(month: string, category: string, total: number) {
  return { month, category, total, type: 'pengeluaran', jumlah_transaksi: 1 }
}

const summary = [
  expense('2026-03-01', 'Makan', 300_000),
  expense('2026-03-01', 'Listrik', 100_000),
  expense('2026-02-01', 'Makan', 200_000),
  expense('2026-01-01', 'Makan', 900_000),
]

function insightAt(now: string) {
  vi.useFakeTimers({ now: new Date(now) })
  return computeFinanceInsight({
    summary,
    currentBalance: 1_000_000,
    currentMonthExpense: 400_000,
  })
}

afterEach(() => {
  vi.useRealTimers()
})

test('compares this month with last month', () => {
  expect(insightAt('2026-03-10T12:00:00+07:00')).toMatchObject({
    pctChangeExpense: 100,
    topCategoryThisMonth: { category: 'Makan', total: 300_000 },
    fastestRisingCategory: { category: 'Makan', pctChange: 50 },
  })
})

test('already counts the new month in the first hours of the first day', () => {
  expect(insightAt('2026-03-01T01:00:00+07:00').topCategoryThisMonth).toEqual({
    category: 'Makan',
    total: 300_000,
  })
})

test('expects the balance at the end of the month from the daily average', () => {
  expect(insightAt('2026-03-10T12:00:00+07:00')).toMatchObject({
    daysLeftInMonth: 21,
    projectedEndBalance: 160_000,
  })
})
