import type { MoneyPlan, Pocket } from '@/features/finance/plan/plan'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { CatNews } from './cat-spot'

const NEARLY_GONE = 0.15

const text = messages.cats.money

function shareLeft({ available, carried, allocated }: Pocket): number {
  return available / (carried + allocated)
}

export type PocketNews = CatNews & { pocket?: string }

export function readPocketNews(
  plan: MoneyPlan | null | undefined,
  pocketId?: string,
): PocketNews {
  if (!plan?.isAllocated) return { mood: 'calm' }
  const pockets = plan.pockets.filter(
    ({ id, kind, carried, allocated, spent }) =>
      kind === 'spending' &&
      carried + allocated + spent > 0 &&
      (!pocketId || id === pocketId),
  )
  const worst = pockets.toSorted((a, b) => a.available - b.available)[0]
  if (!worst) return { mood: 'calm' }
  const { name, available } = worst
  if (available < 0) {
    return {
      mood: 'hissing',
      words: text.over(name, formatRupiah(-available)),
      pocket: name,
    }
  }
  const tightest = pockets.toSorted((a, b) => shareLeft(a) - shareLeft(b))[0] ?? worst
  if (shareLeft(tightest) < NEARLY_GONE) {
    return {
      mood: 'stern',
      words: text.left(tightest.name, formatRupiah(tightest.available)),
      pocket: tightest.name,
    }
  }
  return { mood: 'happy', words: pocketId ? undefined : text.safe }
}
