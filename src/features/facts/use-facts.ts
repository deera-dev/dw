import { useQuery } from '@tanstack/react-query'
import type { TablesUpdate } from '@/lib/database.types'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { deleteFact, fetchFacts, insertFact, updateFact } from './api'

const KEYS = [queryKeys.householdFacts]

export function useFacts() {
  return useQuery({ queryKey: queryKeys.householdFacts, queryFn: fetchFacts })
}

export function useAddFact() {
  return useSave(insertFact, KEYS)
}

export function useUpdateFact() {
  return useSave(
    ({ id, patch }: { id: string; patch: TablesUpdate<'household_facts'> }) =>
      updateFact(id, patch),
    KEYS,
  )
}

export function useRemoveFact() {
  return useSave(deleteFact, KEYS)
}
