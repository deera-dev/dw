import type { TablesInsert } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { nextYearly, toDateKey, toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { NoteEntry, ReminderNote } from './entry'
import { type NoteLine, TABLE_OF_KIND } from './note-line'

type EntryOf<Kind extends NoteEntry['kind']> = Extract<NoteEntry, { kind: Kind }>

const ALREADY_THERE = '23505'
const SAME_ID = '(id)='
const MORNING = '08:00'

function transactionRow(
  { id, accountId, category }: NoteLine,
  { direction, amount, label, date }: EntryOf<'money'>,
  personId: string,
): TablesInsert<'transactions'> {
  return {
    id,
    type: direction === 'in' ? 'pemasukan' : 'pengeluaran',
    amount,
    category: category.trim() || messages.money.otherCategory,
    description: label,
    account_id: accountId,
    recorded_by: personId,
    transaction_date: date,
  }
}

function reminderRow(
  id: string,
  { title, category, recurrence, date, time }: ReminderNote,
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

function insertLine(line: NoteLine, personId: string) {
  const { id, entry } = line
  const own = { id, created_by: personId }
  switch (entry.kind) {
    case 'money':
      return supabase.from('transactions').insert(transactionRow(line, entry, personId))
    case 'reminder':
      return supabase.from('reminders').insert(reminderRow(id, entry, personId))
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
    case 'note':
      return supabase.from('notes').insert({ ...own, body: entry.body })
    case 'wish':
      return supabase.from('travel_wishlist').insert({ ...own, place_name: entry.place })
  }
}

export async function saveLine(
  line: NoteLine,
  personId: string,
): Promise<'saved' | 'taken'> {
  const { error } = await insertLine(line, personId)
  if (!error) return 'saved'
  if (error.code !== ALREADY_THERE) throw error
  return error.details.includes(SAME_ID) ? 'saved' : 'taken'
}

export async function undoLine({ id, entry }: NoteLine) {
  const table = TABLE_OF_KIND[entry.kind]
  if (table === 'reminders') {
    await unwrap(supabase.from(table).update({ is_active: false }).eq('id', id))
    return
  }
  await unwrap(supabase.from(table).delete().eq('id', id))
  const left = await unwrap(supabase.from(table).select('id').eq('id', id))
  if (left && left.length > 0) throw new Error(`${table} kept the row`)
}
