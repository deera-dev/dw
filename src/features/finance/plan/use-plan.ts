import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import {
  assignCategory,
  fetchPlan,
  moveMoney,
  removePocket,
  saveAllocations,
  savePlanStart,
  savePocket,
} from './api'

const CHANGED = [queryKeys.moneyPlan]

export function useMoneyPlan(month?: string) {
  return useQuery({
    queryKey: [...queryKeys.moneyPlan, month ?? null],
    queryFn: () => fetchPlan(month),
    placeholderData: keepPreviousData,
  })
}

export const useSavePlanStart = () => useSave(savePlanStart, CHANGED)
export const useSavePocket = () => useSave(savePocket, CHANGED)
export const useRemovePocket = () => useSave(removePocket, CHANGED)
export const useAssignCategory = () => useSave(assignCategory, CHANGED)
export const useSaveAllocations = () => useSave(saveAllocations, CHANGED)
export const useMoveMoney = () => useSave(moveMoney, CHANGED)
