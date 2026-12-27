import { z } from 'zod'
import { daysBetween } from '@/shared/local-date'

export const POCKET_KINDS = ['bill', 'spending', 'goal'] as const
export const LEFTOVERS = ['return', 'carry'] as const

const pocketSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(POCKET_KINDS),
  ownerId: z.string().nullable(),
  leftover: z.enum(LEFTOVERS),
  dueDay: z.number().nullable(),
  dueOn: z.string().nullable(),
  targetAmount: z.number().nullable(),
  categories: z.array(z.string()),
  carried: z.number(),
  allocated: z.number(),
  previousAllocated: z.number(),
  spent: z.number(),
  available: z.number(),
  spentBy: z.record(z.string(), z.number()),
})

const planSchema = z.object({
  month: z.string(),
  firstMonth: z.string(),
  monthStartDay: z.number(),
  openingAmount: z.number(),
  startsOn: z.string(),
  endsOn: z.string(),
  income: z.number(),
  isAllocated: z.boolean(),
  unassigned: z.number(),
  unsorted: z.array(z.object({ category: z.string(), amount: z.number() })),
  pockets: z.array(pocketSchema),
})

export type Pocket = z.infer<typeof pocketSchema>
export type PocketKind = Pocket['kind']
export type Leftover = Pocket['leftover']
export type MoneyPlan = z.infer<typeof planSchema>
export type PocketGroup = { kind: PocketKind; pockets: Pocket[] }

type Spending = { type: string; category: string; recorded_by: string }

export function readPlan(answer: unknown): MoneyPlan | null {
  return planSchema.nullable().parse(answer)
}

export function isPaid(pocket: Pocket): boolean {
  return pocket.kind === 'bill' && pocket.spent > 0
}

function byDueDate(a: Pocket, b: Pocket): number {
  if (isPaid(a) !== isPaid(b)) return isPaid(a) ? 1 : -1
  return (a.dueOn ?? '9').localeCompare(b.dueOn ?? '9')
}

export function groupPockets(pockets: Pocket[]): PocketGroup[] {
  return POCKET_KINDS.map((kind) => {
    const own = pockets.filter((pocket) => pocket.kind === kind)
    return { kind, pockets: kind === 'bill' ? own.sort(byDueDate) : own }
  }).filter((group) => group.pockets.length > 0)
}

export function includesDay({ startsOn, endsOn }: MoneyPlan, dateKey: string): boolean {
  return dateKey >= startsOn && dateKey <= endsOn
}

export function perDay(
  available: number,
  todayKey: string,
  endsOn: string,
): number | null {
  const days = daysBetween(todayKey, endsOn) + 1
  return available > 0 && days > 0 ? Math.floor(available / days) : null
}

export function undivided(plan: MoneyPlan, amounts: Record<string, number>): number {
  const saved = plan.pockets.reduce((sum, { allocated }) => sum + allocated, 0)
  const typed = Object.values(amounts).reduce((sum, amount) => sum + amount, 0)
  return plan.unassigned + saved - typed
}

function toKey(category: string): string {
  return category.trim().toLowerCase()
}

function takes(pocket: Pocket, category: string): boolean {
  return pocket.categories.some((own) => toKey(own) === toKey(category))
}

export function belongsTo(
  { type, category, recorded_by: personId }: Spending,
  pocket: Pocket,
  pockets: Pocket[],
): boolean {
  if (type !== 'pengeluaran' || !takes(pocket, category)) return false
  if (pocket.ownerId) return pocket.ownerId === personId
  return !pockets.some(
    ({ ownerId, ...other }) =>
      ownerId === personId && takes({ ownerId, ...other }, category),
  )
}

export function freeCategories(
  known: string[],
  pockets: Pocket[],
  ownerId: string | null,
): string[] {
  const others = pockets.filter((pocket) => pocket.ownerId === ownerId)
  return known.filter((category) => !others.some((pocket) => takes(pocket, category)))
}
