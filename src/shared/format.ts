import { addDays, daysBetween, toDateKey } from './local-date'

export function formatNumber(value: number): string {
  const digits = String(Math.abs(Math.round(value)))
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return value <= -0.5 ? `-${grouped}` : grouped
}

const NEAR_DAYS = 120
const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const SHORT_MONTHS = 'Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des'.split(' ')
const MONTHS =
  'Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'.split(
    ' ',
  )

export function formatShortDay(dateKey: string): string {
  return DAYS[new Date(`${dateKey}T00:00:00`).getDay()]?.slice(0, 3) ?? ''
}

export function formatWeekday(dateKey: string): string {
  return DAYS[new Date(`${dateKey}T00:00:00`).getDay()] ?? ''
}

export function formatDay(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return 'Hari ini'
  if (dateKey === addDays(todayKey, -1)) return 'Kemarin'
  if (dateKey === addDays(todayKey, 1)) return 'Besok'
  const date = new Date(`${dateKey}T00:00:00`)
  return `${DAYS[date.getDay()]}, ${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`
}

export function formatFarDay(dateKey: string, todayKey: string): string {
  const spoken = formatDay(dateKey, todayKey)
  const [year] = dateKey.split('-')
  const isNear = Math.abs(daysBetween(todayKey, dateKey)) < NEAR_DAYS
  return isNear || year === todayKey.slice(0, 4) ? spoken : `${spoken} ${year}`
}

export function formatWithin(dateKey: string, todayKey: string): string {
  const spoken = formatFarDay(dateKey, todayKey)
  return spoken.includes(',') ? spoken : spoken.toLowerCase()
}

export function formatToday(now: Date): string {
  return `${DAYS[now.getDay()]}, ${now.getDate()} ${SHORT_MONTHS[now.getMonth()]}`
}

export function formatMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-')
  return `${MONTHS[Number(month) - 1]} ${year}`
}

export function formatShortMonth(monthKey: string): string {
  return SHORT_MONTHS[Number(monthKey.split('-')[1]) - 1] ?? ''
}

export function formatDecimal(value: number): string {
  return String(Math.round(value * 10) / 10).replace('.', ',')
}

export function formatWeight(kilograms: number): string {
  return String(Math.round(kilograms * 1000) / 1000).replace('.', ',')
}

export function formatShortAmount(value: number): string {
  if (value >= 1_000_000) return `${formatDecimal(value / 1_000_000)} jt`
  if (value >= 1_000) return `${Math.round(value / 1_000)} rb`
  return formatNumber(value)
}

export function formatRupiah(value: number): string {
  const amount = formatNumber(value)
  return amount.startsWith('-') ? `-Rp${amount.slice(1)}` : `Rp${amount}`
}

export function formatTime(iso: string): string {
  const date = new Date(iso)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}.${minutes}`
}

export function formatDate(dateKey: string): string {
  const [, month, day] = dateKey.split('-').map(Number)
  return `${day} ${MONTHS[(month ?? 1) - 1]}`
}

export function formatClock(time: string): string {
  return time.slice(0, 5).replace(':', '.')
}

export function formatMoment(iso: string, todayKey: string): string {
  return `${formatDay(toDateKey(new Date(iso)), todayKey)}, ${formatTime(iso)}`
}
