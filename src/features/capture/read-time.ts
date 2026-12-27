const TIME = /\bjam (\d{1,2})(?:[.:](\d{2}))?(?: (pagi|siang|sore|malam))?(?= |$)/
const PART_HOURS: Record<string, [number, number]> = {
  pagi: [1, 11],
  siang: [10, 15],
  sore: [15, 18],
  malam: [18, 23],
}
const EARLIEST_LIKELY_HOUR = 7

export type SpokenTime = { time: string; otherTime: string | null; rest: string }

function toClock(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

function hourIn(part: string, hour: number): number | null {
  const [from, to] = PART_HOURS[part] ?? [0, 23]
  return [hour, hour + 12].find((option) => option >= from && option <= to) ?? null
}

export function readTime(text: string): SpokenTime | null {
  const found = TIME.exec(text)
  if (!found) return null
  const [spoken, spokenHour, spokenMinute = '0', part] = found
  const hour = Number(spokenHour)
  const minute = Number(spokenMinute)
  const rest = text.replace(spoken, ' ')
  if (hour > 23 || minute > 59 || /\bjam\b/.test(rest)) return null

  if (part) {
    const exact = hourIn(part, hour)
    return exact === null ? null : { time: toClock(exact, minute), otherTime: null, rest }
  }
  if (hour === 0 || hour >= 12) {
    return { time: toClock(hour, minute), otherTime: null, rest }
  }
  const [morning, evening] = [toClock(hour, minute), toClock(hour + 12, minute)]
  return hour >= EARLIEST_LIKELY_HOUR
    ? { time: morning, otherTime: evening, rest }
    : { time: evening, otherTime: morning, rest }
}
