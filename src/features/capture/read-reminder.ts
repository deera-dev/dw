import { readThings } from '@/shared/outing'
import { guessCategory } from '@/shared/reminder-category'
import type { ReminderNote } from './entry'
import { readMoment } from './read-moment'

const OPENING =
  /^(?:tolong )?(?:ingetin|ingatin|ingatkan|ingetkan)(?: aku| saya)?(?: buat| untuk| soal)? /
const LEFTOVER_TIME =
  /\d|\b(?:tiap|setiap|depan|nanti|minggu|bulan|tahun|sampai|kecuali|sebelum|sesudah|senin|selasa|rabu|kamis|jumat|sabtu|besok|lusa|tanggal|wulan|denny)\b/

const GOING = /^(.+?)(?: di (.+?))?(?:,? (?:jangan lupa )?bawa (.+))?$/

export function readReminder(text: string, now: Date): ReminderNote | null {
  const opening = OPENING.exec(text)
  const moment = opening && readMoment(text.slice(opening[0].length), now)
  if (!moment?.time || !moment.date) return null
  const { date, time, otherTime, recurrence, rest } = moment
  const said = rest.replace(/\s+/g, ' ').trim()
  if (!said || LEFTOVER_TIME.test(said)) return null
  const [, before, place = null, things = ''] = GOING.exec(said) ?? []
  const title = before ?? said
  const outing =
    place || things ? { place, travelMinutes: null, bring: readThings(things) } : null
  const category = guessCategory(title)
  const reminder = { title, category, recurrence, date, time, otherTime }
  return { kind: 'reminder', ...reminder, ...(outing && { outing }) }
}
