import { useQuery } from '@tanstack/react-query'
import type { TablesInsert, TablesUpdate } from '@/lib/database.types'
import type { ChecklistActions } from '@/shared/checklist/checklist'
import { messages } from '@/shared/messages'
import { queryKeys } from '@/shared/query-keys'
import { useUserId } from '@/shared/session/session-store'
import { useSave } from '@/shared/use-save'
import {
  deleteItem,
  deletePlace,
  deletePlan,
  fetchAccountNames,
  fetchItems,
  fetchPlaces,
  fetchPlans,
  fetchTripSpending,
  finishPlan,
  insertItems,
  insertPlace,
  insertPlan,
  type Plan,
  reopenPlan,
  updateItem,
  updatePlace,
  updatePlan,
} from './api'

const PLAN_KEYS = [queryKeys.travelPlans]
const PLACE_KEYS = [queryKeys.travelWishlist]
const ITEM_KEYS = [queryKeys.travelChecklist]
const MONEY_KEYS = [
  queryKeys.transactions,
  queryKeys.allTransactions,
  queryKeys.monthlySummary,
  queryKeys.balance,
  queryKeys.currentMonthExpense,
]

export function usePlans() {
  return useQuery({ queryKey: queryKeys.travelPlans, queryFn: fetchPlans })
}

export function useAddPlan() {
  return useSave(
    (plan: TablesInsert<'travel_plans'>) => insertPlan(plan, messages.travel.commonItems),
    [...PLAN_KEYS, ...ITEM_KEYS],
  )
}

export function useUpdatePlan() {
  return useSave(
    ({ id, patch }: { id: string; patch: TablesUpdate<'travel_plans'> }) =>
      updatePlan(id, patch),
    PLAN_KEYS,
  )
}

export function useDeletePlan() {
  return useSave(deletePlan, PLAN_KEYS)
}

export function useFinishPlan() {
  return useSave(
    ({ plan, expense }: { plan: Plan; expense: TablesInsert<'transactions'> | null }) =>
      finishPlan(plan, expense),
    [...PLAN_KEYS, ...MONEY_KEYS],
  )
}

export function useReopenPlan() {
  return useSave(
    ({ plan, status }: { plan: Plan; status: 'rencana' | 'batal' }) =>
      reopenPlan(plan, status),
    [...PLAN_KEYS, ...MONEY_KEYS],
  )
}

export function useAccountNames() {
  return useQuery({
    queryKey: [...queryKeys.accounts, 'names'],
    queryFn: fetchAccountNames,
  })
}

export function useTripSpending(since: string | null) {
  return useQuery({
    queryKey: [...queryKeys.transactions, 'trip', since],
    queryFn: () => fetchTripSpending(since ?? ''),
    enabled: since !== null,
  })
}

export function usePlaces() {
  return useQuery({ queryKey: queryKeys.travelWishlist, queryFn: fetchPlaces })
}

export function useAddPlace() {
  return useSave(insertPlace, PLACE_KEYS)
}

export function useUpdatePlace() {
  return useSave(
    ({ id, patch }: { id: string; patch: TablesUpdate<'travel_wishlist'> }) =>
      updatePlace(id, patch),
    PLACE_KEYS,
  )
}

export function useDeletePlace() {
  return useSave(deletePlace, PLACE_KEYS)
}

export function useTravelItems(planId: string) {
  return useQuery({
    queryKey: [...queryKeys.travelChecklist, planId],
    queryFn: () => fetchItems(planId),
  })
}

export function useTravelItemActions(planId: string): ChecklistActions {
  const userId = useUserId()
  const add = useSave(insertItems, ITEM_KEYS)
  const update = useSave(
    ({ id, patch }: { id: string; patch: TablesUpdate<'travel_checklist_items'> }) =>
      updateItem(id, patch),
    ITEM_KEYS,
  )
  const remove = useSave(deleteItem, ITEM_KEYS)
  return {
    add: (titles) =>
      add.mutateAsync(
        titles.map((title) => ({ title, created_by: userId, travel_plan_id: planId })),
      ),
    update: (id, patch) => update.mutateAsync({ id, patch }),
    remove: remove.mutateAsync,
  }
}
