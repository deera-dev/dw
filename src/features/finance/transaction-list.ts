import { toDateKey } from '@/shared/local-date'
import type { Transaction, Transfer } from './account-balance'

export function dateOf(transaction: Transaction): string {
  return transaction.transaction_date.slice(0, 10)
}

export type MoneyRecord = Transaction | Transfer

export function dayOf(record: MoneyRecord): string {
  return 'transfer_date' in record ? record.transfer_date.slice(0, 10) : dateOf(record)
}

export function mergeRecords(
  transactions: Transaction[],
  transfers: Transfer[],
): MoneyRecord[] {
  const oldest = transactions.at(-1)
  const shown = transfers.filter(
    (transfer) => !oldest || dayOf(transfer) >= dateOf(oldest),
  )
  return [...transactions, ...shown].sort(
    (a, b) =>
      dayOf(b).localeCompare(dayOf(a)) || b.created_at.localeCompare(a.created_at),
  )
}

export function spentThisMonthBy(
  transactions: Transaction[],
  personId: string,
  now: Date,
): number {
  const month = toDateKey(now).slice(0, 7)
  return transactions
    .filter(
      (transaction) =>
        transaction.type === 'pengeluaran' &&
        transaction.recorded_by === personId &&
        dateOf(transaction).startsWith(month),
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0)
}

export function frequentCategories(
  transactions: Transaction[],
  type: string,
  limit: number,
): string[] {
  const counts = new Map<string, number>()
  for (const { type: ownType, category } of transactions) {
    if (ownType === type) counts.set(category, (counts.get(category) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([category]) => category)
}

export function usualAccountId(
  transactions: Transaction[],
  accountIds: string[],
  personId: string | undefined,
): string | null {
  const known = transactions.filter(
    ({ account_id }) => account_id && accountIds.includes(account_id),
  )
  const last = known.find(({ recorded_by }) => recorded_by === personId) ?? known[0]
  return last?.account_id ?? accountIds[0] ?? null
}
