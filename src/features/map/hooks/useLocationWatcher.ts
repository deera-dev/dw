import * as Location from 'expo-location'
import { useEffect, useRef } from 'react'
import { showAlert } from '../../../shared/lib/confirm'
import { describeError } from '../../../shared/lib/describeError'
import { messages } from '../../../shared/messages'
import { useUpsertLocation } from './useMap'

export function useLocationWatcher(profileId: string | undefined, enabled: boolean) {
  const { mutate: upsertLocation } = useUpsertLocation()
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null)

  useEffect(() => {
    if (!enabled || !profileId) {
      subscriptionRef.current?.remove()
      subscriptionRef.current = null
      return
    }

    let cancelled = false
    const pid = profileId

    async function start() {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') {
        showAlert(
          'Izin lokasi ditolak',
          'Aktifkan izin lokasi di pengaturan HP supaya fitur berbagi lokasi bisa jalan.',
        )
        return
      }
      if (cancelled) return
      subscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 90_000,
          distanceInterval: 50,
        },
        (loc) => {
          upsertLocation({
            profileId: pid,
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            speedMps: loc.coords.speed ?? null,
          })
        },
      )
    }

    start().catch((e: unknown) =>
      showAlert(messages.errors.locationNotShared, describeError(e)),
    )

    return () => {
      cancelled = true
      subscriptionRef.current?.remove()
      subscriptionRef.current = null
    }
  }, [enabled, profileId, upsertLocation])
}
