import { daysUntil } from './clock.ts'
import type { PushPocket } from './facts.ts'
import { inDays, type Planned } from './planned.ts'

const NEARLY_SPENT = 0.8
const BILL_DAYS = [0, -1]

function planBill(now: Date, pocket: PushPocket): Planned[] {
  if (pocket.spent > 0 || !pocket.dueOn) return []
  const days = daysUntil(pocket.dueOn, now)
  if (!BILL_DAYS.includes(days)) return []
  return [
    {
      key: `bill:${pocket.id}:${pocket.dueOn}:${days}`,
      switch: 'bills',
      who: 'joji',
      title: `${pocket.name} udah dibayar?`,
      body: `Jatuh temponya ${inDays(days)}.`,
      url: `/money/question?bill=${pocket.id}`,
      isQuestion: true,
      isLasting: true,
      hour: 9,
      until: 20,
    },
  ]
}

function planPocket({ id, month, name, planned, spent }: PushPocket): Planned[] {
  if (planned <= 0 || spent < planned * NEARLY_SPENT) return []
  const isFull = spent >= planned
  return [
    {
      key: `pocket:${id}:${month}:${isFull ? 'full' : 'nearly'}`,
      switch: 'pockets',
      who: 'joji',
      title: isFull ? `Hsss, uang ${name} habis` : `Uang ${name} tinggal dikit`,
      body: isFull ? 'Bisa ditutup dari pos lain.' : 'Sisanya ada di Rencana.',
      url: `/money/plan/${id}`,
      isLasting: true,
      hour: 0,
      until: 24,
    },
  ]
}

export function planPockets(now: Date, pockets: PushPocket[]): Planned[] {
  return pockets.flatMap((pocket) => {
    if (pocket.kind === 'bill') return planBill(now, pocket)
    return pocket.kind === 'spending' ? planPocket(pocket) : []
  })
}
