import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'

export function useOpenedNotification() {
  const router = useRouter()
  useEffect(() => {
    const worker = navigator.serviceWorker
    if (!worker) return
    function openPage({ data }: MessageEvent<{ open?: string }>) {
      if (data.open) router.history.push(data.open)
    }
    worker.addEventListener('message', openPage)
    return () => worker.removeEventListener('message', openPage)
  }, [router])
}
