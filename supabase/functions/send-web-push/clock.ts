export const MINUTE_MS = 60_000
export const HOUR_MS = 60 * MINUTE_MS
export const DAY_MS = 24 * HOUR_MS
const JAKARTA_OFFSET_MS = 7 * HOUR_MS

function toJakarta(time: Date): Date {
  return new Date(time.getTime() + JAKARTA_OFFSET_MS)
}

export function dayNumber(time: Date): number {
  return Math.floor(toJakarta(time).getTime() / DAY_MS)
}

export function dateKey(time: Date): string {
  return toJakarta(time).toISOString().slice(0, 10)
}

export function startOfDay(day: number): Date {
  return new Date(day * DAY_MS - JAKARTA_OFFSET_MS)
}

export function daysUntil(dateKey: string, now: Date): number {
  return Math.round(Date.parse(dateKey) / DAY_MS) - dayNumber(now)
}

export function writeClock(time: Date): string {
  return toJakarta(time).toISOString().slice(11, 16).replace(':', '.')
}

export function isQuiet(now: Date, from: string, to: string): boolean {
  const clock = toJakarta(now).toISOString().slice(11, 16)
  return from <= to ? clock >= from && clock < to : clock >= from || clock < to
}
