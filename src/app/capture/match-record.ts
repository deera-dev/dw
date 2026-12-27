import type { MoneyNote } from '@/features/capture/entry'
import type { Transaction, Transfer } from '@/features/finance/account-balance'
import { dayOf } from '@/features/finance/transaction-list'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'

export const TYPE_OF = { in: 'pemasukan', out: 'pengeluaran' } as const

type Records = { transactions: Transaction[]; transfers: Transfer[] }

type Match = { accountId: string | null; twin: string | null }

export function findSame<Item extends Transaction | Transfer>(
  records: Item[],
  { amount, date }: MoneyNote,
): Item[] {
  return records.filter((record) => record.amount === amount && dayOf(record) === date)
}

const describeTwin = ({ description, category, amount }: Transaction) =>
  `${description || category}, ${formatRupiah(amount)}`

export function matchRecord(
  { transactions, transfers }: Records,
  entry: MoneyNote,
  accountId: string | null,
  pictured: Set<string>,
): Match {
  const same = findSame(transactions, entry)
  if (entry.direction === 'transfer') {
    const [transaction] = same
    const [transfer] = findSame(transfers, entry)
    if (transaction) return { accountId, twin: describeTwin(transaction) }
    if (!transfer) return { accountId, twin: null }
    const twin = `${messages.money.transfer}, ${formatRupiah(transfer.amount)}`
    return { accountId, twin }
  }
  const type = TYPE_OF[entry.direction]
  const alike = same.filter((record) => record.type === type)
  const open = alike.filter(({ id }) => !pictured.has(id))
  const [only] = open
  if (!accountId && only?.account_id && open.length === 1) {
    return { accountId: only.account_id, twin: null }
  }
  const isJoined = open.some(
    ({ account_id: own }) => accountId && (!own || own === accountId),
  )
  const [twin] = alike
  return { accountId, twin: twin && !isJoined ? describeTwin(twin) : null }
}
