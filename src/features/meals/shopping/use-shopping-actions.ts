import type { ChecklistActions } from '@/shared/checklist/checklist'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { deleteShoppingItem, insertShoppingItems, updateShoppingItem } from './api'
import { menuIngredients } from './list'
import { answerStaple } from './staples/api'
import { thingOf } from './thing'
import { useMealsAhead, useShopping } from './use-shopping'

const KEYS = [queryKeys.shoppingItems, queryKeys.staples]

type Patch = Parameters<ChecklistActions['update']>[1]

export function useShoppingActions(): ChecklistActions {
  const { items = [] } = useShopping()
  const { meals, recipes, now } = useMealsAhead()
  const itemOf = (id: string) => items.find((item) => item.id === id)
  const atHome = () => ({ is_done: true, cleared_at: new Date().toISOString() })

  function isOnTheMenu(title: string) {
    return menuIngredients(meals, recipes, now).some(
      (ingredient) => thingOf(ingredient) === thingOf(title),
    )
  }

  async function change({ id, patch }: { id: string; patch: Patch }) {
    const item = itemOf(id)
    if (!item?.isFromMenu) return updateShoppingItem(id, patch)
    const { title } = item
    const isRenamed = patch.title && thingOf(patch.title) !== thingOf(title)
    return insertShoppingItems([
      { title, ...patch },
      ...(isRenamed ? [{ title, ...atHome() }] : []),
    ])
  }

  async function remove(id: string) {
    const item = itemOf(id)
    if (item?.isFromMenu) return insertShoppingItems([{ title: item.title, ...atHome() }])
    if (item?.filled_by_dw_at) return answerStaple({ title: item.title, sign: 'still' })
    if (item && isOnTheMenu(item.title)) return updateShoppingItem(id, atHome())
    return deleteShoppingItem(id)
  }

  const add = useSave(
    (titles: string[]) => insertShoppingItems(titles.map((title) => ({ title }))),
    KEYS,
  )
  const update = useSave(change, KEYS)
  const removal = useSave(remove, KEYS)
  return {
    add: add.mutateAsync,
    update: (id, patch) => update.mutateAsync({ id, patch }),
    remove: removal.mutateAsync,
  }
}
