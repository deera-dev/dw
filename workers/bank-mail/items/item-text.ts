import { dayKey, monthNumber, readDay, readRupiah } from '../values'

const DAY =
  /\b(?:(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})[\s/.-]+([a-z]{3,9}|\d{1,2})[\s/.,-]+(\d{4})|([a-z]{3,9})\.? (\d{1,2}),? (\d{4}))\b/gi
const ZONE = '+07:00'
const ZONE_MS = 7 * 3_600_000

export function textAfter(lines: string[], labels: string[]): string | null {
  for (const label of labels) {
    const wanted = label.toLowerCase()
    for (const [index, line] of lines.entries()) {
      const [name = '', ...rest] = line.split(':')
      const names = [name, ...name.split(' / ')].map((part) => part.trim().toLowerCase())
      if (!names.includes(wanted)) continue
      const value = rest.join(':').trim() || lines[index + 1]?.replace(/^:\s*/, '')
      if (value) return value
    }
  }
  return null
}

export function rupiahOf(lines: string[], labels: string[]): number | null {
  for (const label of labels) {
    const amount = readRupiah(textAfter(lines, [label]) ?? '')
    if (amount) return amount
  }
  return null
}

export function daysIn(text: string, isEnglish = false): string[] {
  const days = [...text.matchAll(DAY)].flatMap((found) => {
    const [, year, month, day, localDay, localMonth, localYear, name, nameDay, nameYear] =
      found
    if (year && month && day) return [dayKey(year, month, day)]
    if (name && nameDay && nameYear) return [dayKey(nameYear, name, nameDay)]
    if (!localDay || !localMonth || !localYear) return []
    const local = dayKey(localYear, localMonth, localDay)
    const turned =
      isEnglish && /^\d+$/.test(localMonth)
        ? dayKey(localYear, localDay, localMonth)
        : null
    return [local, turned]
  })
  return [...new Set(days.filter((day) => day !== null))]
}

export function readMonth(text: string): string | null {
  const [, name, year] = text.match(/\b([a-z]{3,9}) (\d{4})\b/i) ?? []
  return name && year ? dayKey(year, String(monthNumber(name)), '01') : null
}

export const monthOf = (day: string | null) => day && `${day.slice(0, 7)}-01`

export function localDay(date: Date): string {
  return new Date(date.getTime() + ZONE_MS).toISOString().slice(0, 10)
}

export function instantOf(text: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text)) return null
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)
  const date = new Date(hasZone ? text : `${text}${ZONE}`)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export function momentOf(text: string): { day: string | null; startsAt: string | null } {
  const startsAt = instantOf(text)
  return { startsAt, day: startsAt ? localDay(new Date(startsAt)) : readDay(text) }
}
