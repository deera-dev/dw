import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { fetchActivityLog } from '../api'

export function useActivityLog() {
  return useQuery({ queryKey: queryKeys.activityLog, queryFn: () => fetchActivityLog() })
}
