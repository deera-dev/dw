import { useEffect } from 'react'

export function useAwakeScreen() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let isOver = false

    async function keepAwake() {
      if (document.hidden) return
      const next = await navigator.wakeLock.request('screen').catch(() => null)
      if (isOver) next?.release()
      else lock = next
    }

    keepAwake()
    document.addEventListener('visibilitychange', keepAwake)
    return () => {
      isOver = true
      document.removeEventListener('visibilitychange', keepAwake)
      lock?.release()
    }
  }, [])
}
