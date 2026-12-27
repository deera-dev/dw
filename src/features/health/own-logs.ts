import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { formatDecimal } from '@/shared/format'
import { messages } from '@/shared/messages'

export type BodyLogKind = 'weight' | 'pressure' | 'water' | 'smoking' | 'exercise'

export type OwnLog = { recordedAt: string; value: string; count: number }

type Period = { personId: string; from: string; until: string }

type Filtered<Query> = {
  eq: (column: 'created_by', value: string) => Query
  gte: (column: 'recorded_at', value: string) => Query
  lte: (column: 'recorded_at', value: string) => Query
  order: (column: 'recorded_at', options: { ascending: boolean }) => Query
}

const text = messages.health

function pickOwn<Query extends Filtered<Query>>(
  query: Query,
  { personId, from, until }: Period,
): Query {
  return query
    .eq('created_by', personId)
    .gte('recorded_at', from)
    .lte('recorded_at', until)
    .order('recorded_at', { ascending: false })
}

const READERS: Record<BodyLogKind, (period: Period) => Promise<OwnLog[]>> = {
  weight: async (period) => {
    const logs = await unwrap(pickOwn(supabase.from('weight_logs').select('*'), period))
    return logs.map((log) => ({
      recordedAt: log.recorded_at,
      value: messages.home.kilograms(formatDecimal(log.weight_kg)),
      count: 1,
    }))
  },
  pressure: async (period) => {
    const query = supabase.from('blood_pressure_logs').select('*')
    return (await unwrap(pickOwn(query, period))).map((log) => ({
      recordedAt: log.recorded_at,
      value: `${log.systolic}/${log.diastolic}`,
      count: 1,
    }))
  },
  water: async (period) => {
    const logs = await unwrap(pickOwn(supabase.from('water_logs').select('*'), period))
    return logs.map((log) => ({
      recordedAt: log.recorded_at,
      value: text.glasses(log.amount_glasses),
      count: log.amount_glasses,
    }))
  },
  smoking: async (period) => {
    const logs = await unwrap(pickOwn(supabase.from('smoking_logs').select('*'), period))
    return logs.map((log) => ({
      recordedAt: log.recorded_at,
      value: text.cigarettes(log.cigarette_count),
      count: log.cigarette_count,
    }))
  },
  exercise: async (period) => {
    const logs = await unwrap(pickOwn(supabase.from('exercise_logs').select('*'), period))
    return logs.map((log) => ({
      recordedAt: log.recorded_at,
      value: `${log.activity}, ${messages.capture.minutes(log.duration_minutes)}`,
      count: log.duration_minutes,
    }))
  },
}

export function fetchOwnLogs(kind: BodyLogKind, period: Period): Promise<OwnLog[]> {
  return READERS[kind](period)
}
