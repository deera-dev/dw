import { useQuery } from '@tanstack/react-query'
import type { TablesUpdate } from '@/lib/database.types'
import type { ChecklistActions } from '@/shared/checklist/checklist'
import { queryKeys } from '@/shared/query-keys'
import { useUserId } from '@/shared/session/session-store'
import { useSave } from '@/shared/use-save'
import {
  deleteContact,
  deleteItem,
  fetchContacts,
  fetchItems,
  insertContact,
  insertItems,
  insertPregnancy,
  updateContact,
  updateItem,
  updatePregnancy,
} from './api'

const ITEM_KEYS = [queryKeys.pregnancyChecklist]
const CONTACT_KEYS = [queryKeys.pregnancyContacts]

export function useSavePregnancy(id: string | undefined) {
  const userId = useUserId()
  return useSave(
    (values: TablesUpdate<'pregnancy_profile'>) => {
      const row = { ...values, updated_by: userId }
      return id ? updatePregnancy(id, row) : insertPregnancy(row)
    },
    [queryKeys.pregnancyProfile],
  )
}

export function usePregnancyItems() {
  return useQuery({ queryKey: queryKeys.pregnancyChecklist, queryFn: fetchItems })
}

export function usePregnancyItemActions(): ChecklistActions {
  const userId = useUserId()
  const add = useSave(insertItems, ITEM_KEYS)
  const update = useSave(
    ({ id, patch }: { id: string; patch: TablesUpdate<'pregnancy_checklist_items'> }) =>
      updateItem(id, patch),
    ITEM_KEYS,
  )
  const remove = useSave(deleteItem, ITEM_KEYS)
  return {
    add: (titles) =>
      add.mutateAsync(titles.map((title) => ({ title, created_by: userId }))),
    update: (id, patch) => update.mutateAsync({ id, patch }),
    remove: remove.mutateAsync,
  }
}

export function useContacts() {
  return useQuery({ queryKey: queryKeys.pregnancyContacts, queryFn: fetchContacts })
}

export function useAddContact() {
  return useSave(insertContact, CONTACT_KEYS)
}

export function useUpdateContact() {
  return useSave(
    ({
      id,
      patch,
    }: {
      id: string
      patch: TablesUpdate<'pregnancy_emergency_contacts'>
    }) => updateContact(id, patch),
    CONTACT_KEYS,
  )
}

export function useDeleteContact() {
  return useSave(deleteContact, CONTACT_KEYS)
}
