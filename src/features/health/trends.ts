import type { Tables } from '@/lib/database.types'
import { idealWeightRangeKg } from './bmi'

const STEADY_KG = 0.3
const SAFE_KG_PER_WEEK = 0.5
const COMPARED_WEIGHTS = 5
const COMPARED_PRESSURES = 3
const WEEK_MS = 7 * 86_400_000

const round = (value: number) => Math.round(value * 10) / 10

export function weightChange(newestFirst: number[]): number | null {
  const compared = newestFirst.slice(0, COMPARED_WEIGHTS)
  const [newest] = compared
  const oldest = compared.at(-1)
  if (compared.length < 2 || newest === undefined || oldest === undefined) return null
  const change = round(newest - oldest)
  return Math.abs(change) > STEADY_KG ? change : 0
}

export type WeightGoal = {
  min: number
  max: number
  change: number
  weeks: number
}

export function weightGoal(weightKg: number, heightCm: number): WeightGoal {
  const { min, max } = idealWeightRangeKg(heightCm)
  const change =
    weightKg < min ? round(min - weightKg) : weightKg > max ? round(max - weightKg) : 0
  return { min, max, change, weeks: Math.ceil(Math.abs(change) / SAFE_KG_PER_WEEK) }
}

export function averagePressure(
  newestFirst: Pick<Tables<'blood_pressure_logs'>, 'systolic' | 'diastolic'>[],
): { systolic: number; diastolic: number; count: number } | null {
  const compared = newestFirst.slice(0, COMPARED_PRESSURES)
  const count = compared.length
  if (count < 2) return null
  const average = (pick: 'systolic' | 'diastolic') =>
    Math.round(compared.reduce((sum, log) => sum + log[pick], 0) / count)
  return { systolic: average('systolic'), diastolic: average('diastolic'), count }
}

export function smokingCost(
  profile: Pick<Tables<'profiles'>, 'cigarette_pack_price' | 'cigarettes_per_pack'>,
  cigarettes: number,
): number {
  if (profile.cigarettes_per_pack <= 0) return 0
  return (profile.cigarette_pack_price / profile.cigarettes_per_pack) * cigarettes
}

export function smokedSince(
  logs: Pick<Tables<'smoking_logs'>, 'cigarette_count' | 'recorded_at'>[],
  since: Date,
): number {
  return logs
    .filter((log) => Date.parse(log.recorded_at) >= since.getTime())
    .reduce((sum, log) => sum + log.cigarette_count, 0)
}

export function weekBefore(now: Date): Date {
  return new Date(now.getTime() - WEEK_MS)
}
