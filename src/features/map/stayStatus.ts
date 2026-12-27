import { distanceMeters } from '../../shared/lib/geo'
import type { Tables } from '../../shared/types/database'
import {
  DRIVING_SPEED_THRESHOLD_MPS,
  HOME_RADIUS_M,
  OVERNIGHT_MIN_HOURS,
} from './constants'

type LocationRow = Tables<'locations'>
type SavedPlace = Tables<'saved_places'>

export function isDriving(loc: LocationRow | undefined | null): boolean {
  if (!loc?.speed_mps) return false
  return loc.speed_mps >= DRIVING_SPEED_THRESHOLD_MPS
}

export function isAtHome(
  loc: LocationRow | undefined | null,
  savedPlaces: SavedPlace[],
): boolean {
  if (!loc) return false
  return savedPlaces
    .filter((p) => p.category === 'rumah')
    .some(
      (home) =>
        distanceMeters(loc.latitude, loc.longitude, home.latitude, home.longitude) <
        HOME_RADIUS_M,
    )
}

export function isLikelyOvernightStay(
  loc: LocationRow | undefined | null,
  nowMs: number,
): boolean {
  if (!loc) return false
  const arrivedAt = new Date(loc.arrived_at)
  const hoursHere = (nowMs - arrivedAt.getTime()) / 3_600_000
  if (hoursHere < OVERNIGHT_MIN_HOURS) return false
  const arrivedHour = arrivedAt.getHours()
  return arrivedHour >= 20 || arrivedHour < 5
}

export type StayLabel = { icon: string; text: string }

export function describeStay(
  loc: LocationRow | undefined | null,
  savedPlaces: SavedPlace[],
  nowMs: number,
): StayLabel {
  if (isAtHome(loc, savedPlaces)) return { icon: '🏠', text: 'Di rumah' }
  if (isLikelyOvernightStay(loc, nowMs))
    return { icon: '🌙', text: 'Kemungkinan menginap' }
  return { icon: '📍', text: 'Di sini' }
}
