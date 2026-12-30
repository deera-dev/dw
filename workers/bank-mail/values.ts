const MONTHS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'mei|may',
  'jun',
  'jul',
  'agu|aug',
  'sep',
  'okt|oct',
  'nov',
  'des|dec',
].map((names) => new RegExp(`^(${names})`, 'i'))

const OFFSETS: Record<string, string> = { WIB: '+07:00', WITA: '+08:00', WIT: '+09:00' }

export function readRupiah(text: string): number | null {
  const found = text.match(/^(?:rp|idr)\.?\s*(\d[\d.,]*)/i)?.[1]?.replace(/[.,]+$/, '')
  if (!found) return null
  const whole = found.replace(/[.,]\d{1,2}$/, '').replace(/[.,]/g, '')
  const amount = Number(whole)
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null
}

export function monthNumber(text: string): number {
  const number = Number(text)
  return Number.isNaN(number) ? MONTHS.findIndex((month) => month.test(text)) + 1 : number
}

export function dayKey(year: string, month: string, day: string): string | null {
  const key = [year, String(monthNumber(month)).padStart(2, '0'), day.padStart(2, '0')]
  const date = new Date(`${key.join('-')}T00:00:00Z`)
  return date.toString() !== 'Invalid Date' && date.getUTCDate() === Number(day)
    ? key.join('-')
    : null
}

export function readDay(text: string): string | null {
  const iso = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/)
  const local = text.match(/\b(\d{1,2})[\s/.-]+([a-z]{3,9}|\d{1,2})[\s/.,-]+(\d{4})\b/i)
  const [year, month, day] = iso
    ? [iso[1], iso[2], iso[3]]
    : [local?.[3], local?.[2], local?.[1]]
  return year && month && day ? dayKey(year, month, day) : null
}

export function readMoment(text: string): string | null {
  const day = readDay(text)
  const time = text.match(
    /\b([01]?\d|2[0-3])[:.]([0-5]\d)(?:[:.]([0-5]\d))?(?!\d|[.,]\d)/,
  )
  if (!day || !time) return null
  const zone = text.match(/\b(WIB|WITA|WIT)\b/)?.[1] ?? 'WIB'
  const clock = [time[1]?.padStart(2, '0'), time[2], time[3] ?? '00'].join(':')
  return new Date(`${day}T${clock}${OFFSETS[zone]}`).toISOString()
}
