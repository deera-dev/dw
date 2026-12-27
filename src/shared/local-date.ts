function atMidnight(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00`)
}

export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function toMonthKey(date: Date): string {
  return toDateKey(date).slice(0, 7)
}

export function addDays(dateKey: string, days: number): string {
  const date = atMidnight(dateKey)
  date.setDate(date.getDate() + days)
  return toDateKey(date)
}

export function startOfWeek(dateKey: string): string {
  const daysSinceMonday = (atMidnight(dateKey).getDay() + 6) % 7
  return addDays(dateKey, -daysSinceMonday)
}
