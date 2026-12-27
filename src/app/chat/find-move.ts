import { saysAmount } from '@/features/capture/check-numbers'
import type { MoneyPlan } from '@/features/finance/plan/plan'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { ChatAnswer } from './answer'
import type { PocketMove } from './turn'

const text = messages.chat.move

function findPocket(plan: MoneyPlan, wanted: string) {
  const key = wanted.trim().toLowerCase()
  const pocket = plan.pockets.find(({ name }) => name.trim().toLowerCase() === key)
  return pocket && { id: pocket.id, name: pocket.name, left: pocket.available }
}

export function findMove(
  move: NonNullable<ChatAnswer['move']>,
  message: string,
  plan: MoneyPlan | null,
): PocketMove | string {
  const from =
    move.from === null
      ? { id: null, name: messages.plan.unassigned, left: plan?.unassigned ?? 0 }
      : plan && findPocket(plan, move.from)
  const to = plan && findPocket(plan, move.to)
  if (!plan || !from || !to || from.id === to.id) return text.unknownPocket
  if (!saysAmount(message, move.amount)) return text.unknownAmount
  if (from.left < move.amount) return text.notEnough(from.name, formatRupiah(from.left))
  return { month: plan.month, from, to, amount: move.amount }
}
