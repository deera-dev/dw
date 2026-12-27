import { useEffect, useRef } from 'react'
import { useUserId } from '@/shared/session/session-store'
import { useDeviceSharing } from './device-sharing'
import { isWorthSending, type Sent } from './position'
import { useSendLocation } from './use-map'

export function useLocationSender() {
  const userId = useUserId()
  const isOn = useDeviceSharing((state) => state.isOn)
  const refuse = useDeviceSharing((state) => state.refuse)
  const { mutate: send } = useSendLocation()
  const previous = useRef<Sent | null>(null)

  useEffect(() => {
    if (!isOn || !userId) return
    const watch = navigator.geolocation.watchPosition(
      ({ coords, timestamp }) => {
        const { latitude, longitude, speed } = coords
        const next = { latitude, longitude, at: timestamp }
        if (!isWorthSending(previous.current, next)) return
        previous.current = next
        send({ latitude, longitude, speed })
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) refuse()
      },
      { enableHighAccuracy: false, maximumAge: 30_000 },
    )
    return () => {
      navigator.geolocation.clearWatch(watch)
      previous.current = null
    }
  }, [isOn, userId, send, refuse])
}
