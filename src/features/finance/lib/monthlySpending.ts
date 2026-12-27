import type { Tables } from '../../../shared/types/database'

export type MonthTotal = { month: string; total: number }

export function monthlySpending(
  summary: Tables<'v_monthly_summary'>[],
  months: number,
): MonthTotal[] {
  const totals = new Map<string, number>()
  for (const row of summary) {
    if (row.type !== 'pengeluaran' || !row.month) continue
    totals.set(row.month, (totals.get(row.month) ?? 0) + (row.total ?? 0))
  }
  return [...totals.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-months)
    .map(([month, total]) => ({ month, total }))
}
