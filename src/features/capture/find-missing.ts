import { findLineProblem } from './line-problem'
import type { Doubt, NoteLine } from './note-line'

export type Missing =
  'twin' | 'amount' | 'date' | 'account' | 'toAccount' | 'category' | 'time'

const AMOUNT_DOUBTS: Doubt[] = ['amount', 'parts']

export function withoutDoubts(line: NoteLine, settled: Doubt[]): NoteLine {
  if (!line.receipt) return line
  const doubts = line.receipt.doubts.filter((doubt) => !settled.includes(doubt))
  return { ...line, receipt: { ...line.receipt, doubts } }
}

export function findMissing(line: NoteLine, now: Date): Missing[] {
  const { entry, accountId, toAccountId, category, receipt } = line
  if (entry.kind === 'reminder') {
    return entry.otherTime || findLineProblem(line, now) ? ['time'] : []
  }
  if (entry.kind !== 'money') return []
  const doubts = receipt?.doubts ?? []
  const isTransfer = entry.direction === 'transfer'
  const isMissing: Record<Missing, boolean> = {
    twin: Boolean(receipt?.twin),
    amount: entry.amount <= 0 || AMOUNT_DOUBTS.some((doubt) => doubts.includes(doubt)),
    date: doubts.includes('date'),
    account: !accountId || doubts.includes('account'),
    toAccount: isTransfer && (!toAccountId || toAccountId === accountId),
    category: !isTransfer && category.trim() === '',
    time: false,
  }
  return (Object.keys(isMissing) as Missing[]).filter((name) => isMissing[name])
}
