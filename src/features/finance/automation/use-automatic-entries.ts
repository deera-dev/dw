import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { type AutomaticEntry, fetchAutomaticEntries } from './api'

export function useAutomaticEntries() {
  const { data } = useQuery({
    queryKey: queryKeys.automaticEntries,
    queryFn: fetchAutomaticEntries,
  })
  const byRecord = new Map<string, AutomaticEntry>()
  for (const entry of data ?? []) {
    const recordId = entry.transaction_id ?? entry.transfer_id
    if (recordId) byRecord.set(recordId, entry)
  }
  return byRecord
}
