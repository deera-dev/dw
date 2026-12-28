import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { type AutomaticEntry, fetchAutomaticEntries } from './api'

function useMailEntries() {
  return useQuery({
    queryKey: queryKeys.automaticEntries,
    queryFn: fetchAutomaticEntries,
  })
}

export function useMailDirections(transferId: string) {
  const { data = [], isPending } = useMailEntries()
  const mails = data.filter(({ transfer_id }) => transfer_id === transferId)
  const directions = (['in', 'out'] as const).filter((direction) =>
    mails.some((mail) => mail.direction === direction),
  )
  return { directions, isPending }
}

export function useAutomaticEntries() {
  const { data } = useMailEntries()
  const byRecord = new Map<string, AutomaticEntry>()
  for (const entry of data ?? []) {
    const recordId = entry.transaction_id ?? entry.transfer_id
    if (recordId) byRecord.set(recordId, entry)
  }
  return byRecord
}
