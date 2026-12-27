import { useLocation, useNavigate, useRouter } from '@tanstack/react-router'
import { useCallback, useEffect, useRef } from 'react'

declare module '@tanstack/react-router' {
  interface HistoryState {
    overlay?: string
  }
}

export function useOverlay() {
  const navigate = useNavigate()
  const router = useRouter()
  const overlay = useLocation({ select: ({ state }) => state.overlay ?? null })
  const closing = useRef(false)

  useEffect(() => {
    if (!overlay) closing.current = false
  }, [overlay])

  const open = useCallback(
    (name: string) => {
      navigate({
        to: '.',
        search: true,
        state: (current) => ({ ...current, overlay: name }),
        resetScroll: false,
      })
    },
    [navigate],
  )

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    router.history.back()
  }, [router])

  return { overlay, open, close }
}
