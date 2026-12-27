import type { NoteLine } from '@/features/capture/note-line'
import { renewKey } from '@/features/capture/record-money'

export type LinesState = { lines: NoteLine[]; saved: NoteLine[]; problem: string | null }

export type LinesStore = {
  state: LinesState
  read: () => LinesState
  change: (patch: Partial<LinesState>) => void
}

export function renewLine(line: NoteLine): NoteLine {
  const { receipt } = line
  return {
    ...line,
    id: line.reading ? line.id : crypto.randomUUID(),
    record: null,
    receipt: receipt && { ...receipt, key: renewKey(receipt.key) },
  }
}
