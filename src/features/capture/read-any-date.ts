import { addDays } from '@/shared/local-date'

const MONTHS = [
  'jan(?:uari)?',
  'feb(?:ruari)?',
  'mar(?:et)?',
  'apr(?:il)?',
  'mei',
  'juni?',
  'juli?',
  'ag(?:u|s|ustus)',
  'sep(?:t|tember)?',
  'okt(?:ober)?',
  'nov(?:ember)?',
  'des(?:ember)?',
].map((name) => new RegExp(`^${name}$`))

const NAMED = /\b(?:tanggal |tgl )?(\d{1,2}) ([a-z]{3,9})(?: (20\d{2}))?\b/
const PLAIN = /\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/
const NEAR = /\b(hari ini|barusan|tadi(?: pagi| siang| sore)?|kemarin)\b/
const AGO = /\b(\d{1,2}|se)\s?(hari|minggu) (?:yang )?lalu\b/
const LAST_WEEK = /\bminggu lalu\b/
const DAYS_IN: Record<string, number> = { hari: 1, minggu: 7 }

type Found = { date: string; rest: string }

function toDay(year: number, month: number, day: number): string | null {
  const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  const isReal = month >= 1 && month <= 12 && day >= 1 && addDays(key, 0) === key
  return isReal ? key : null
}

function withoutYear(month: number, day: number, today: string, isPast: boolean) {
  const year = Number(today.slice(0, 4))
  const days = [year - 1, year, year + 1].flatMap((each) => toDay(each, month, day) ?? [])
  return isPast
    ? (days.findLast((date) => date <= today) ?? null)
    : (days.find((date) => date >= today) ?? null)
}

export function readAnyDate(text: string, today: string, isPast: boolean): Found | null {
  const found = (said: string, date: string | null) =>
    date ? { date, rest: text.replace(said, ' ') } : null
  const plain = PLAIN.exec(text)
  if (plain) {
    const [day = 0, month = 0, year = 0] = plain.slice(1).map(Number)
    return found(plain[0], toDay(year, month, day))
  }
  const named = NAMED.exec(text)
  const month = MONTHS.findIndex((name) => name.test(named?.[2] ?? '')) + 1
  if (named && month > 0) {
    const day = Number(named[1])
    const date = named[3]
      ? toDay(Number(named[3]), month, day)
      : withoutYear(month, day, today, isPast)
    return found(named[0], date)
  }
  if (!isPast) return null
  const [near] = NEAR.exec(text) ?? []
  if (near) return found(near, near === 'kemarin' ? addDays(today, -1) : today)
  const [ago, count = '', unit = ''] = AGO.exec(text) ?? []
  if (ago) {
    const days = (count === 'se' ? 1 : Number(count)) * (DAYS_IN[unit] ?? 1)
    return found(ago, addDays(today, -days))
  }
  const [week] = LAST_WEEK.exec(text) ?? []
  return week ? found(week, addDays(today, -7)) : null
}
