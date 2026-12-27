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

export function addMonths(monthKey: string, months: number): string {
  const date = atMidnight(`${monthKey}-01`)
  date.setMonth(date.getMonth() + months)
  return toMonthKey(date)
}

export function monthDays(monthKey: string): string[] {
  const days: string[] = []
  for (let day = `${monthKey}-01`; day.startsWith(monthKey); day = addDays(day, 1)) {
    days.push(day)
  }
  return days
}

export function weekdayColumn(dateKey: string): number {
  return daysBetween(startOfWeek(dateKey), dateKey) + 1
}

export function daysBetween(from: string, to: string): number {
  return Math.round((atMidnight(to).getTime() - atMidnight(from).getTime()) / 86_400_000)
}

export function toIso(dateKey: string, time = '00:00'): string {
  return new Date(`${dateKey}T${time}:00`).toISOString()
}

export function nextYearly(iso: string, todayKey: string): string {
  const monthAndDay = toDateKey(new Date(iso)).slice(4)
  const year = Number(todayKey.slice(0, 4))
  const thisYear = addDays(`${year}${monthAndDay}`, 0)
  return thisYear >= todayKey ? thisYear : addDays(`${year + 1}${monthAndDay}`, 0)
}
