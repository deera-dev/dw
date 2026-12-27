import { addDays, toDateKey } from '@/shared/local-date'
import type { ReminderNote } from './entry'
import { readDay } from './read-day'
import { readTime, type SpokenTime } from './read-time'

const OPENING =
  /^(?:tolong )?(?:ingetin|ingatin|ingatkan|ingetkan)(?: aku| saya)?(?: buat| untuk| soal)? /
const LEFTOVER_TIME =
  /\d|\b(?:tiap|setiap|depan|nanti|minggu|bulan|tahun|sampai|kecuali|sebelum|sesudah|senin|selasa|rabu|kamis|jumat|sabtu|besok|lusa|tanggal|wulan|denny)\b/

const CATEGORIES: [ReminderNote['category'], RegExp][] = [
  ['obat', /\b(?:obat|vitamin|suplemen)\b/],
  ['kontrol_dokter', /\b(?:kontrol|dokter|bidan|usg)\b/],
  ['cek_kesehatan', /\b(?:timbang|tensi)\b/],
  ['tagihan', /\b(?:bayar|tagihan|iuran)\b/],
]

function clockOf(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function stillAhead({ time, otherTime }: SpokenTime, now: string) {
  const [first, second = null] = [time, otherTime].filter((clock) => clock && clock > now)
  return first ? { time: first, otherTime: second } : { time, otherTime }
}

export function readReminder(text: string, now: Date): ReminderNote | null {
  const opening = OPENING.exec(text)
  if (!opening) return null
  const today = toDateKey(now)
  const spokenTime = readTime(text.slice(opening[0].length))
  if (!spokenTime) return null
  const { date, recurrence, rest } = readDay(spokenTime.rest, today)
  const title = rest.replace(/\s+/g, ' ').trim()
  if (!title || LEFTOVER_TIME.test(title)) return null

  const clock = clockOf(now)
  const mayBeToday = recurrence === 'sekali' && (date === null || date === today)
  const { time, otherTime } = mayBeToday ? stillAhead(spokenTime, clock) : spokenTime
  const isPast = mayBeToday && time <= clock
  if (isPast && date === today) return null

  return {
    kind: 'reminder',
    title,
    category: CATEGORIES.find(([, words]) => words.test(title))?.[0] ?? 'umum',
    recurrence,
    date: date ?? (isPast ? addDays(today, 1) : today),
    time,
    otherTime,
  }
}
