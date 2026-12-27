import { notifyManager, useQueryClient } from '@tanstack/react-query'
import { useCallback, useSyncExternalStore } from 'react'

export type DataState = 'waiting' | 'failed' | 'ready'

export function useDataState(): DataState {
  const cache = useQueryClient().getQueryCache()
  const subscribe = useCallback(
    (onChange: () => void) => cache.subscribe(notifyManager.batchCalls(onChange)),
    [cache],
  )
  return useSyncExternalStore(subscribe, () => {
    const shown = cache.getAll().filter((query) => query.isActive())
    if (shown.some(({ state }) => state.status === 'error')) return 'failed'
    const isWaiting = shown.some(({ state }) => state.status === 'pending')
    return isWaiting ? 'waiting' : 'ready'
  })
}
