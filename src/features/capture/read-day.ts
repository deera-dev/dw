import { addDays } from '@/shared/local-date'

const WEEKDAYS = 'minggu senin selasa rabu kamis jumat sabtu'.split(' ')
const MONTHS =
  'januari februari maret april mei juni juli agustus september oktober november desember'.split(
    ' ',
  )
const RELATIVE_DAYS: Record<string, number> = { 'hari ini': 0, besok: 1, lusa: 2 }

const RELATIVE = /\b(hari ini|besok|lusa)\b/
const WEEKDAY = new RegExp(
  `\\b(tiap |setiap )?(?:hari )?(${WEEKDAYS.join('|')})(?: ini)?\\b`,
)
const DATE = new RegExp(`\\btanggal (\\d{1,2})(?: (${MONTHS.join('|')}))?\\b`)
const DAILY = /\b(?:tiap|setiap) hari\b/

export type SpokenDay = {
  date: string | null
  recurrence: 'sekali' | 'harian' | 'mingguan'
  rest: string
}

function nextWeekday(today: string, weekday: number): string {
  const current = new Date(`${today}T00:00:00`).getDay()
  return addDays(today, (weekday - current + 7) % 7 || 7)
}

function nextDate(today: string, day: number, month: number | null): string | null {
  const [year = 0, currentMonth = 1] = today.split('-').map(Number)
  for (let step = 0; step < 12; step += 1) {
    const candidate = (currentMonth - 1 + step) % 12
    if (month !== null && candidate !== month) continue
    const candidateYear = year + Math.floor((currentMonth - 1 + step) / 12)
    const key = `${candidateYear}-${String(candidate + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    if (key < today) continue
    return addDays(key, 0) === key ? key : null
  }
  return null
}

export function readDay(text: string, today: string): SpokenDay {
  const daily = DAILY.exec(text)
  if (daily) {
    return { date: null, recurrence: 'harian', rest: text.replace(daily[0], ' ') }
  }
  const relative = RELATIVE.exec(text)
  if (relative) {
    const [spoken] = relative
    const date = addDays(today, RELATIVE_DAYS[spoken] ?? 0)
    return { date, recurrence: 'sekali', rest: text.replace(spoken, ' ') }
  }
  const dated = DATE.exec(text)
  if (dated) {
    const month = dated[2] ? MONTHS.indexOf(dated[2]) : null
    const date = nextDate(today, Number(dated[1]), month)
    if (date) return { date, recurrence: 'sekali', rest: text.replace(dated[0], ' ') }
  }
  const named = WEEKDAY.exec(text)
  if (named) {
    return {
      date: nextWeekday(today, WEEKDAYS.indexOf(named[2] ?? '')),
      recurrence: named[1] ? 'mingguan' : 'sekali',
      rest: text.replace(named[0], ' '),
    }
  }
  return { date: null, recurrence: 'sekali', rest: text }
}
