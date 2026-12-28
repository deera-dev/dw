import { dayNumber, HOUR_MS, MINUTE_MS, startOfDay, writeClock } from './clock.ts'
import type { PersonalFacts } from './personal-facts.ts'

export type RainHour = { from: Date; until: Date }

type Forecast = {
  hourly: {
    time: number[]
    precipitation_probability: (number | null)[]
    precipitation: (number | null)[]
  }
}

const JAKARTA = { latitude: -6.2, longitude: 106.8 }
const LIKELY = 60
const LEAST_MM = 0.5
const LETTER_HOURS = [7, 20]
const PATIENCE_MS = 3000
const FRESH_MS = 30 * MINUTE_MS
const OUT_MS = 2 * HOUR_MS
const CREDIT = '(Open-Meteo.com)'

let kept: { at: number; place: string; rain: RainHour[] } | null = null

const hourOf = (now: Date) =>
  Math.floor((now.getTime() - startOfDay(dayNumber(now)).getTime()) / HOUR_MS)

export function needsWeather(now: Date, isLeavingSoon: boolean): boolean {
  return isLeavingSoon || LETTER_HOURS.includes(hourOf(now))
}

export function readRain({ hourly }: Forecast): RainHour[] {
  return hourly.time.flatMap((time, index) => {
    const isLikely = (hourly.precipitation_probability[index] ?? 0) >= LIKELY
    const isWet = (hourly.precipitation[index] ?? 0) >= LEAST_MM
    const until = new Date(time * 1000)
    return isLikely && isWet ? [{ from: new Date(until.getTime() - HOUR_MS), until }] : []
  })
}

export async function askRain(
  now: Date,
  area: PersonalFacts['area'],
): Promise<RainHour[]> {
  const { latitude, longitude } = area ?? JAKARTA
  const place = `latitude=${latitude.toFixed(1)}&longitude=${longitude.toFixed(1)}`
  if (kept?.place === place && now.getTime() - kept.at < FRESH_MS) return kept.rain
  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?${place}&hourly=precipitation_probability,precipitation&timeformat=unixtime&timezone=Asia%2FJakarta&forecast_days=2`,
    { signal: AbortSignal.timeout(PATIENCE_MS) },
  ).catch(() => null)
  if (!response?.ok) return []
  const rain = readRain(await response.json())
  kept = { at: now.getTime(), place, rain }
  return rain
}

export function rainLines(rain: RainHour[], from: Date, until: Date): string[] {
  const wet = rain.filter((hour) => hour.until > from && hour.from < until)
  const [first] = wet
  const last = wet.at(-1)
  if (!first || !last) return []
  const hours = `jam ${writeClock(first.from)} sampai ${writeClock(last.until)}`
  const isBroken = last.until.getTime() - first.from.getTime() > wet.length * HOUR_MS
  return [
    `Kemungkinan hujan: ${isBroken ? 'sesekali antara ' : ''}${hours}, bawa payung ${CREDIT}`,
  ]
}

export function rainOnTheWay(rain: RainHour[], leavesAt: Date, startsAt: Date): string[] {
  const back = startsAt.getTime() + OUT_MS
  return rain.some(({ from, until }) => until > leavesAt && from.getTime() < back)
    ? [`Kemungkinan hujan, bawa payung ${CREDIT}.`]
    : []
}
