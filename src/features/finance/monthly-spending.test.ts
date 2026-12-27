import { expect, test } from 'vitest'
import { monthlySpending } from './monthly-spending'

function row(month: string, type: string, total: number) {
  return { month, type, total, category: 'Makan', jumlah_transaksi: 1 }
}

test('adds the categories of a month and keeps the latest months in order', () => {
  const summary = [
    row('2026-03-01', 'pengeluaran', 100),
    row('2026-03-01', 'pengeluaran', 50),
    row('2026-03-01', 'pemasukan', 900),
    row('2026-02-01', 'pengeluaran', 70),
    row('2026-01-01', 'pengeluaran', 20),
  ]
  expect(monthlySpending(summary, 2)).toEqual([
    { month: '2026-02-01', total: 70 },
    { month: '2026-03-01', total: 150 },
  ])
})
