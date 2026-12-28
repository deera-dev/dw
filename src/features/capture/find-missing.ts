import { findLineProblem } from './line-problem'
import {
  type Doubt,
  type NoteLine,
  type Reading,
  type ReadingDoubt,
  twinOf,
} from './note-line'

export type Missing =
  | 'figures'
  | 'owner'
  | 'taken'
  | 'twin'
  | 'amount'
  | 'date'
  | 'account'
  | 'toAccount'
  | 'category'
  | 'time'

const AMOUNT_DOUBTS: Doubt[] = ['amount', 'parts']

export function withoutDoubts(line: NoteLine, settled: Doubt[]): NoteLine {
  if (!line.receipt) return line
  const doubts = line.receipt.doubts.filter((doubt) => !settled.includes(doubt))
  return { ...line, receipt: { ...line.receipt, doubts } }
}

export function withReading(line: NoteLine, patch: Partial<Reading>): NoteLine {
  return line.reading ? { ...line, reading: { ...line.reading, ...patch } } : line
}

export function settleReading(line: NoteLine, settled: ReadingDoubt): NoteLine {
  const doubts = line.reading?.doubts.filter((doubt) => doubt !== settled) ?? []
  return withReading(line, { doubts })
}

export function findMissing(line: NoteLine, now: Date): Missing[] {
  const { entry, accountId, toAccountId, category, receipt } = line
  if (line.reading) return line.reading.doubts
  if (entry.kind === 'reminder' || entry.kind === 'errand') {
    return entry.otherTime || findLineProblem(line, now) ? ['time'] : []
  }
  if (entry.kind !== 'money') return []
  const doubts = receipt?.doubts ?? []
  const isTransfer = entry.direction === 'transfer'
  const isMissing: Record<Missing, boolean> = {
    figures: false,
    owner: false,
    taken: false,
    twin: twinOf(line) !== null,
    amount: entry.amount <= 0 || AMOUNT_DOUBTS.some((doubt) => doubts.includes(doubt)),
    date: doubts.includes('date'),
    account: !accountId || doubts.includes('account'),
    toAccount: isTransfer && (!toAccountId || toAccountId === accountId),
    category: !isTransfer && category.trim() === '',
    time: false,
  }
  return (Object.keys(isMissing) as Missing[]).filter((name) => isMissing[name])
}
