export type DayPart = 'morning' | 'midday' | 'afternoon' | 'evening'

export const MEAL_ORDER = ['sarapan', 'siang', 'malam'] as const

export type MealType = (typeof MEAL_ORDER)[number]

const STILL_NOW_MS = 30 * 60_000

export function dayPartOf(now: Date): DayPart {
  const hour = now.getHours()
  if (hour < 11) return 'morning'
  if (hour < 15) return 'midday'
  return hour < 19 ? 'afternoon' : 'evening'
}

export const LEAD_MEAL: Record<DayPart, MealType | null> = {
  morning: null,
  midday: 'siang',
  afternoon: 'malam',
  evening: null,
}

export const MEALS_AHEAD: Record<DayPart, readonly MealType[]> = {
  morning: MEAL_ORDER,
  midday: ['malam'],
  afternoon: [],
  evening: [],
}

export function splitByTime<Item extends { occurs_at: string }>(
  items: Item[],
  now: Date,
): { ahead: Item[]; passed: Item[] } {
  const cutOff = now.getTime() - STILL_NOW_MS
  const isAhead = (item: Item) => new Date(item.occurs_at).getTime() >= cutOff
  const sorted = items.toSorted(
    (a, b) => new Date(a.occurs_at).getTime() - new Date(b.occurs_at).getTime(),
  )
  return {
    ahead: sorted.filter(isAhead),
    passed: sorted.filter((item) => !isAhead(item)),
  }
}
