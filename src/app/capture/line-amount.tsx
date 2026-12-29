import type { NoteLine } from '@/features/capture/note-line'
import { type Direction, SignedAmount } from '@/features/finance/signed-amount'
import { formatRupiah } from '@/shared/format'

type Flow = { direction: Direction; amount: number }

function flowOf({ entry, record }: NoteLine): Flow | null {
  if (entry.kind !== 'money' || entry.direction === 'transfer') return null
  if (record?.status === 'transfer') return null
  return { direction: entry.direction, amount: entry.amount }
}

export function LineAmount({ line, words }: { line: NoteLine; words: string }) {
  const flow = flowOf(line)
  const amount = flow && formatRupiah(flow.amount)
  const start = amount ? words.lastIndexOf(amount) : -1
  if (!flow || !amount || start < 0) return words
  return (
    <>
      {words.slice(0, start)}
      <SignedAmount {...flow} hasCurrency />
      {words.slice(start + amount.length)}
    </>
  )
}
