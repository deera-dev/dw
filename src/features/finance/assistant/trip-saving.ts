import { addDays, addMonths } from '@/shared/local-date'
import type { MoneyPlan, Pocket } from '../plan/plan'

export const TRIP_CATEGORY = 'Jalan-Jalan'

export function tripPocket({ pockets }: MoneyPlan): Pocket | undefined {
  return pockets.find(({ categories }) =>
    categories.some(
      (category) => category.trim().toLowerCase() === TRIP_CATEGORY.toLowerCase(),
    ),
  )
}

export function monthStartsUntil({ endsOn }: MoneyPlan, date: string): number {
  const first = addDays(endsOn, 1)
  const day = Number(first.slice(8))
  let count = 0
  let start = first
  while (start <= date) {
    count += 1
    start = addDays(`${addMonths(first.slice(0, 7), count)}-01`, day - 1)
  }
  return count
}

export type TripSaving = { saved: number; missing: number; perMonth: number | null }

export function savingFor(
  plan: MoneyPlan,
  pocket: Pocket,
  budget: number,
  date: string | null,
  today: string,
): TripSaving {
  const saved = Math.max(pocket.available, 0)
  const missing = Math.max(budget - saved, 0)
  const starts = date !== null && date >= today ? monthStartsUntil(plan, date) : 0
  return {
    saved,
    missing,
    perMonth: missing > 0 && starts > 0 ? Math.ceil(missing / starts) : null,
  }
}
