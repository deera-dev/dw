import type { Transaction } from './account-balance'

export function spentOn(transactions: Transaction[], dateKey: string) {
  const spent = transactions.filter(
    ({ type, transaction_date: date }) =>
      type === 'pengeluaran' && date.slice(0, 10) === dateKey,
  )
  return {
    amount: spent.reduce((sum, { amount }) => sum + amount, 0),
    count: spent.length,
  }
}
