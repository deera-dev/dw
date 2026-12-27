import type { Tables } from '@/lib/database.types'

export type Account = Tables<'accounts'>
export type Transaction = Tables<'transactions'>
export type Transfer = Tables<'account_transfers'>

export type AccountType = 'bank' | 'tabungan' | 'saham' | 'cash' | 'lainnya'

export const ACCOUNT_TYPE_OPTIONS: AccountType[] = [
  'bank',
  'tabungan',
  'saham',
  'cash',
  'lainnya',
]

export function computeAccountBalance(
  account: Account,
  transactions: Transaction[],
  transfers: Transfer[] = [],
): number {
  let balance = account.initial_balance
  for (const tx of transactions) {
    if (tx.account_id !== account.id) continue
    if (tx.type === 'pemasukan') balance += tx.amount
    else if (tx.type === 'pengeluaran') balance -= tx.amount
  }
  for (const { from_account_id, to_account_id, amount } of transfers) {
    if (from_account_id === account.id) balance -= amount
    if (to_account_id === account.id) balance += amount
  }
  return balance
}

export const isBalanceUnknown = (account: Account) => account.is_balance_known === false

export const listUnknownBalances = (accounts: Account[]) =>
  accounts.filter(isBalanceUnknown).map(({ name }) => name)

export function computeTotalWealth(
  accounts: Account[],
  transactions: Transaction[],
  transfers: Transfer[] = [],
): number | null {
  const known = accounts.filter((account) => !isBalanceUnknown(account))
  if (accounts.length > 0 && known.length === 0) return null
  return known.reduce(
    (sum, account) => sum + computeAccountBalance(account, transactions, transfers),
    0,
  )
}

function isSameMonth(dateStr: string, ref: Date) {
  const d = new Date(dateStr)
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth()
}

export function computeCurrentMonthCashFlow(
  transactions: Transaction[],
  now: Date = new Date(),
) {
  let income = 0
  let expense = 0
  for (const tx of transactions) {
    if (!isSameMonth(tx.transaction_date, now)) continue
    if (tx.type === 'pemasukan') income += tx.amount
    else if (tx.type === 'pengeluaran') expense += tx.amount
  }
  return { income, expense, net: income - expense }
}
