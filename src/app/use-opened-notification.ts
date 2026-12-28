import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'

const OPENED = 'dw-opened'
const OPENED_ADDRESS = '/opened-notification'

async function takeOpened(): Promise<string | null> {
  if (!('caches' in window)) return null
  const cache = await caches.open(OPENED)
  const kept = await cache.match(OPENED_ADDRESS)
  if (!kept) return null
  await cache.delete(OPENED_ADDRESS)
  return kept.text()
}

export function useOpenedNotification() {
  const router = useRouter()
  useEffect(() => {
    const worker = navigator.serviceWorker
    if (!worker) return

    async function openKept() {
      if (document.hidden) return
      const address = await takeOpened().catch(() => null)
      if (address?.startsWith('/') && address !== router.state.location.href) {
        router.history.push(address)
      }
    }

    openKept()
    worker.addEventListener('message', openKept)
    document.addEventListener('visibilitychange', openKept)
    return () => {
      worker.removeEventListener('message', openKept)
      document.removeEventListener('visibilitychange', openKept)
    }
  }, [router])
}
