import type { QueryClient } from '@tanstack/react-query'
import {
  checkDisplay,
  type LastMeasures,
  toLogId,
} from '@/features/capture/check-display'
import type { DisplayAnswer } from '@/features/capture/display-answer'
import type { NoteLine } from '@/features/capture/note-line'
import { fetchRecentPressures, fetchRecentWeights } from '@/features/health/api'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { queryKeys } from '@/shared/query-keys'

const FRESH_MS = 30_000

async function loadLast(
  queryClient: QueryClient,
  personId: string,
): Promise<LastMeasures> {
  const [weights, pressures] = await Promise.all([
    queryClient.fetchQuery({
      queryKey: queryKeys.weights,
      queryFn: fetchRecentWeights,
      staleTime: FRESH_MS,
    }),
    queryClient.fetchQuery({
      queryKey: queryKeys.pressures,
      queryFn: fetchRecentPressures,
      staleTime: FRESH_MS,
    }),
  ])
  const weight = weights.find((log) => log.created_by === personId)
  const pressure = pressures.find((log) => log.created_by === personId)
  const partner = weights.find((log) => log.created_by !== personId)
  return {
    mine: {
      weight: weight?.weight_kg ?? null,
      systolic: pressure?.systolic ?? null,
      diastolic: pressure?.diastolic ?? null,
    },
    partner: partner ? { weight: partner.weight_kg } : null,
  }
}

export async function isLogKnown(picture: string): Promise<boolean> {
  const id = toLogId(picture)
  const found = await Promise.all([
    unwrap(supabase.from('weight_logs').select('id').eq('id', id)),
    unwrap(supabase.from('blood_pressure_logs').select('id').eq('id', id)),
    unwrap(supabase.from('notes').select('id').eq('id', id)),
  ])
  return found.flat().some((row) => row.id === id)
}

export async function toReadingLine(
  display: DisplayAnswer,
  { picture, takenAt }: { picture: string; takenAt: Date },
  { queryClient, personId }: { queryClient: QueryClient; personId: string },
): Promise<NoteLine> {
  const last = await loadLast(queryClient, personId)
  const { entry, reading } = checkDisplay(display, {
    picture,
    takenAt,
    now: new Date(),
    last,
  })
  return {
    id: toLogId(picture),
    entry,
    reading,
    accountId: null,
    toAccountId: null,
    category: '',
    receipt: null,
    record: null,
  }
}
