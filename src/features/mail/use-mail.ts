import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { answerMailItem, fetchMailItems } from './api'

export function useMailItems() {
  return useQuery({ queryKey: queryKeys.mailItems, queryFn: fetchMailItems })
}

export const useAnswerMailItem = () =>
  useSave(answerMailItem, [
    queryKeys.mailItems,
    queryKeys.reminders,
    queryKeys.occurrences,
    queryKeys.todayReminders,
  ])
