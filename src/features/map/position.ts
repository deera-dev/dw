import { distanceMeters } from './geo'

const LONGEST_SILENCE_MS = 90_000
const SHORTEST_MOVE_M = 50

export type Sent = { latitude: number; longitude: number; at: number }

export function isWorthSending(
  previous: Sent | null,
  { latitude, longitude, at }: Sent,
): boolean {
  if (!previous || at - previous.at >= LONGEST_SILENCE_MS) return true
  return (
    distanceMeters(previous.latitude, previous.longitude, latitude, longitude) >=
    SHORTEST_MOVE_M
  )
}

export function readPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15_000,
      maximumAge: 30_000,
    })
  })
}
