import { fetchPlan, saveAllocations, savePlanStart, savePocket } from '../api'
import type { MoneyPlan } from '../plan'
import type { DraftPocket, MoneyDraft } from './money-draft'
import { toKey } from './usual-spending'

function findExisting({ pockets }: MoneyPlan, draft: DraftPocket) {
  const wanted = draft.categories.map(toKey)
  return pockets.find(
    ({ name, categories }) =>
      toKey(name) === toKey(draft.name) ||
      categories.some((category) => wanted.includes(toKey(category))),
  )?.id
}

async function openPlan({ startDay, moneyNow }: MoneyDraft): Promise<MoneyPlan> {
  const plan = await fetchPlan(undefined)
  if (plan) return plan
  await savePlanStart({ startDay, moneyNow })
  const started = await fetchPlan(undefined)
  if (!started) throw new Error('plan_missing')
  return started
}

export async function acceptDraft(draft: MoneyDraft): Promise<void> {
  const plan = await openPlan(draft)
  const amounts: Record<string, number> = {}
  for (const pocket of draft.pockets) {
    const { pocketId, name, kind, categories, dueDay, amount } = pocket
    const id =
      pocketId ??
      findExisting(plan, pocket) ??
      (await savePocket({
        id: null,
        name,
        kind,
        leftover: 'return',
        dueDay,
        targetAmount: null,
        categories,
      }))
    amounts[id] = (amounts[id] ?? 0) + amount
  }
  await saveAllocations({ month: plan.month, amounts })
}
