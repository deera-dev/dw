import { useSyncExternalStore } from 'react'

function listen(notify: () => void) {
  document.addEventListener('visibilitychange', notify)
  return () => document.removeEventListener('visibilitychange', notify)
}

export function usePageVisible(): boolean {
  return useSyncExternalStore(listen, () => document.visibilityState !== 'hidden')
}
