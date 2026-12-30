import type { TablesInsert } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { nextYearly, toDateKey, toIso } from '@/shared/local-date'
import type { Measure } from './check-display'
import type { NoteEntry, ReminderNote } from './entry'
import { type NoteLine, type Reading, TABLE_OF_KIND } from './note-line'
import { recordMoney, undoMoney } from './record-money'
import { saveFact, undoFact } from './save-fact'
import { writeMeasure } from './write-measure'

type RowEntry = Exclude<NoteEntry, { kind: 'money' | 'fact' }>
type EntryOf<Kind extends NoteEntry['kind']> = Extract<NoteEntry, { kind: Kind }>

const ALREADY_THERE = '23505'
const NOT_ALLOWED = '42501'
const SAME_ID = '(id)='
const MORNING = '08:00'

function reminderRow(
  id: string,
  { title, category, recurrence, date, time, outing }: ReminderNote,
  personId: string,
): TablesInsert<'reminders'> {
  return {
    id,
    title,
    category,
    recurrence,
    start_at: toIso(date, time),
    is_urgent: true,
    created_by: personId,
    ...(outing && {
      place: outing.place,
      travel_minutes: outing.travelMinutes,
      bring: outing.bring,
    }),
  }
}

function importantDateRow(
  id: string,
  { title, date }: EntryOf<'importantDate'>,
  personId: string,
): TablesInsert<'reminders'> {
  const next = nextYearly(toIso(date, MORNING), toDateKey(new Date()))
  return {
    id,
    title,
    category: 'tanggal_penting',
    recurrence: 'tahunan',
    start_at: toIso(next, MORNING),
    is_urgent: false,
    created_by: personId,
  }
}

function insertRow(id: string, entry: RowEntry, personId: string) {
  const own = { id, created_by: personId }
  switch (entry.kind) {
    case 'reminder':
      return supabase.from('reminders').insert(reminderRow(id, entry, personId))
    case 'errand':
      return supabase.from('errands').insert({
        ...own,
        title: entry.title,
        assigned_to: entry.assignedTo,
        due_on: entry.date,
        due_time: entry.time,
      })
    case 'water':
      return supabase.from('water_logs').insert({ ...own, amount_glasses: entry.glasses })
    case 'smoking':
      return supabase
        .from('smoking_logs')
        .insert({ ...own, cigarette_count: entry.cigarettes })
    case 'weight':
      return supabase.from('weight_logs').insert({ ...own, weight_kg: entry.kilograms })
    case 'pressure':
      return supabase.from('blood_pressure_logs').insert({
        ...own,
        systolic: entry.systolic,
        diastolic: entry.diastolic,
        pulse: entry.pulse,
      })
    case 'exercise':
      return supabase.from('exercise_logs').insert({
        ...own,
        activity: entry.activity,
        duration_minutes: entry.minutes,
      })
    case 'meal':
      return supabase.from('meal_plans').insert({
        ...own,
        meal_date: entry.date,
        meal_type: entry.meal,
        menu_description: entry.menu,
      })
    case 'importantDate':
      return supabase.from('reminders').insert(importantDateRow(id, entry, personId))
    case 'trip':
      return supabase.from('travel_plans').insert({
        ...own,
        destination: entry.destination,
        planned_date: entry.date,
      })
    case 'shopping':
      return supabase.from('shopping_items').insert({ ...own, title: entry.title })
    case 'note':
      return supabase.from('notes').insert({ ...own, body: entry.body })
    case 'wish':
      return supabase.from('travel_wishlist').insert({ ...own, place_name: entry.place })
  }
}

async function saveReading(
  line: NoteLine,
  measure: Measure,
  reading: Reading,
  personId: string,
): Promise<NoteLine> {
  const ownerId = reading.ownerId ?? personId
  const own = { id: line.id, created_by: ownerId, recorded_at: reading.takenAt }
  const { error } =
    measure.kind === 'weight'
      ? await supabase
          .from('weight_logs')
          .insert({ ...own, weight_kg: measure.kilograms })
      : await supabase.from('blood_pressure_logs').insert({
          ...own,
          systolic: measure.systolic,
          diastolic: measure.diastolic,
          pulse: measure.pulse,
        })
  if (!error || error.code === ALREADY_THERE) return line
  if (error.code !== NOT_ALLOWED || ownerId === personId) throw error
  const body = writeMeasure(measure)
  await unwrap(supabase.from('notes').insert({ id: line.id, created_by: personId, body }))
  return { ...line, reading: { ...reading, isNoted: true } }
}

export async function saveLine(
  line: NoteLine,
  personId: string,
): Promise<NoteLine | 'taken'> {
  const { id, entry } = line
  if (entry.kind === 'money') return { ...line, record: await recordMoney(line, entry) }
  if (entry.kind === 'fact') return saveFact(line, entry, personId)
  const { reading } = line
  if (reading && (entry.kind === 'pressure' || entry.kind === 'weight')) {
    return saveReading(line, entry, reading, personId)
  }
  const { error } = await insertRow(id, entry, personId)
  if (!error) return line
  if (error.code !== ALREADY_THERE) throw error
  return error.details.includes(SAME_ID) ? line : 'taken'
}

export async function undoLine(line: NoteLine) {
  const { id, entry } = line
  const table = line.reading?.isNoted ? 'notes' : TABLE_OF_KIND[entry.kind]
  if (table === 'transactions') return undoMoney(line)
  if (table === 'household_facts') return undoFact(line)
  if (table === 'reminders') {
    await unwrap(supabase.from(table).update({ is_active: false }).eq('id', id))
    return
  }
  await unwrap(supabase.from(table).delete().eq('id', id))
  const left = await unwrap(supabase.from(table).select('id').eq('id', id))
  if (left && left.length > 0) throw new Error(`${table} kept the row`)
}
