import { guessCategory } from '@/shared/reminder-category'
import type { ReminderNote } from './entry'
import { readMoment } from './read-moment'

const OPENING =
  /^(?:tolong )?(?:ingetin|ingatin|ingatkan|ingetkan)(?: aku| saya)?(?: buat| untuk| soal)? /
const LEFTOVER_TIME =
  /\d|\b(?:tiap|setiap|depan|nanti|minggu|bulan|tahun|sampai|kecuali|sebelum|sesudah|senin|selasa|rabu|kamis|jumat|sabtu|besok|lusa|tanggal|wulan|denny)\b/

export function readReminder(text: string, now: Date): ReminderNote | null {
  const opening = OPENING.exec(text)
  const moment = opening && readMoment(text.slice(opening[0].length), now)
  if (!moment?.time || !moment.date) return null
  const { date, time, otherTime, recurrence, rest } = moment
  const title = rest.replace(/\s+/g, ' ').trim()
  if (!title || LEFTOVER_TIME.test(title)) return null
  const category = guessCategory(title)
  return { kind: 'reminder', title, category, recurrence, date, time, otherTime }
}
