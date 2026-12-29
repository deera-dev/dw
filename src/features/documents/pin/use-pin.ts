import { useQuery } from '@tanstack/react-query'
import { useEffect, useReducer } from 'react'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { fetchAccess, setDocumentPin, unlockDocuments } from './api'

const KEYS = [queryKeys.documentAccess, queryKeys.documentFiles]
const LOCK_CHECK_MS = 15_000

export function useAccess() {
  return useQuery({
    queryKey: queryKeys.documentAccess,
    queryFn: fetchAccess,
    staleTime: 0,
    refetchInterval: ({ state }) =>
      (state.data?.lockedSeconds ?? 0) > 0 ? LOCK_CHECK_MS : false,
  })
}

export function useUnlock() {
  return useSave(unlockDocuments, KEYS)
}

export function useSetPin() {
  return useSave(
    ({ next, current }: { next: string; current?: string }) =>
      setDocumentPin(next, current),
    KEYS,
  )
}

export function useIsOpen(openUntil: number): boolean {
  const [, lookAgain] = useReducer((turn: number) => turn + 1, 0)

  useEffect(() => {
    const left = openUntil - Date.now()
    const timer = left > 0 ? setTimeout(lookAgain, left) : undefined
    document.addEventListener('visibilitychange', lookAgain)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', lookAgain)
    }
  }, [openUntil])

  return openUntil > Date.now()
}
