export type DayGroup<Item> = { date: string; items: Item[] }

export function groupByDay<Item>(
  items: Item[],
  dateOf: (item: Item) => string,
): DayGroup<Item>[] {
  const days = new Map<string, Item[]>()
  for (const item of items) {
    const date = dateOf(item)
    const sameDay = days.get(date)
    if (sameDay) sameDay.push(item)
    else days.set(date, [item])
  }
  return [...days].map(([date, dayItems]) => ({ date, items: dayItems }))
}
