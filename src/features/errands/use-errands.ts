import { useQuery } from '@tanstack/react-query'
import type { TablesUpdate } from '@/lib/database.types'
import { queryKeys } from '@/shared/query-keys'
import { useUserId } from '@/shared/session/session-store'
import { useSave } from '@/shared/use-save'
import { deleteErrand, fetchErrands, insertErrand, updateErrand } from './api'

const KEYS = [queryKeys.errands]

export function useErrands() {
  return useQuery({ queryKey: queryKeys.errands, queryFn: fetchErrands })
}

export function useAddErrand() {
  return useSave(insertErrand, KEYS)
}

export function useUpdateErrand() {
  return useSave(
    ({ id, patch }: { id: string; patch: TablesUpdate<'errands'> }) =>
      updateErrand(id, patch),
    KEYS,
  )
}

export function useFinishErrand() {
  const personId = useUserId()
  return useSave(
    ({ id, isDone }: { id: string; isDone: boolean }) =>
      updateErrand(id, {
        done_at: isDone ? new Date().toISOString() : null,
        done_by: isDone ? personId : null,
      }),
    KEYS,
  )
}

export function useRemoveErrand() {
  return useSave(deleteErrand, KEYS)
}
