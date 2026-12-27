import type { Transaction } from './account-balance'
import { dateOf } from './transaction-list'

const RECENT = 3

export type Payment = { type: string; amount: number; date: string }

function onlyAccount(transactions: Transaction[], accountIds: string[]): string | null {
  const used = new Set(transactions.map(({ account_id }) => account_id))
  const [only] = used
  return used.size === 1 && only && accountIds.includes(only) ? only : null
}

export function certainAccountId(
  transactions: Transaction[],
  accountIds: string[],
  payment: Payment,
  category: string,
): string | null {
  if (accountIds.length === 1) return accountIds[0] ?? null
  const known = transactions.filter(({ type }) => type === payment.type)
  const same = known.filter(
    (one) => one.amount === payment.amount && dateOf(one) === payment.date,
  )
  const recent = category ? known.filter((one) => one.category === category) : []
  return onlyAccount(same, accountIds) ?? onlyAccount(recent.slice(0, RECENT), accountIds)
}
