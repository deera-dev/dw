import { messages } from '@/shared/messages'
import type { Location, Place } from './api'
import { distanceMeters } from './geo'

const DRIVING_SPEED_MPS = 8
const NEARBY_M = 150
const OVERNIGHT_HOURS = 5
const HOME = 'rumah'

function isKnown(location: Location | undefined): location is Location {
  return Boolean(location && (location.latitude !== 0 || location.longitude !== 0))
}

export function knownLocation(location: Location | undefined): Location | null {
  return isKnown(location) ? location : null
}

function nearestPlace(location: Location, places: Place[]): Place | null {
  const [nearest] = places
    .map((place) => ({
      place,
      meters: distanceMeters(
        location.latitude,
        location.longitude,
        place.latitude,
        place.longitude,
      ),
    }))
    .filter(({ meters }) => meters < NEARBY_M)
    .sort((a, b) => a.meters - b.meters)
  return nearest?.place ?? null
}

function staysOvernight(location: Location, now: Date): boolean {
  const arrived = new Date(location.arrived_at)
  const hours = (now.getTime() - arrived.getTime()) / 3_600_000
  const isNight = arrived.getHours() >= 20 || arrived.getHours() < 5
  return hours >= OVERNIGHT_HOURS && isNight
}

export function describeWhereabouts(
  location: Location,
  places: Place[],
  now: Date,
): string {
  const text = messages.map
  if ((location.speed_mps ?? 0) >= DRIVING_SPEED_MPS) return text.onTheRoad
  const place = nearestPlace(location, places)
  if (place) return place.category === HOME ? text.atHome : text.atPlace(place.name)
  return staysOvernight(location, now) ? text.overnight : text.somewhere
}

export function distanceBetween(a: Location, b: Location): number {
  return distanceMeters(a.latitude, a.longitude, b.latitude, b.longitude)
}

export function togetherSince(a: Location, b: Location): Date | null {
  if (distanceBetween(a, b) >= NEARBY_M) return null
  return new Date(Math.max(Date.parse(a.arrived_at), Date.parse(b.arrived_at)))
}
