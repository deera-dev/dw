import { z } from 'zod'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { toDateKey } from '@/shared/local-date'

const draftPocket = z.object({
  pocketId: z.string().nullable(),
  name: z.string(),
  kind: z.enum(['spending', 'bill', 'goal']),
  dueDay: z.number().nullable(),
  amount: z.number(),
  usual: z.number(),
})

const settings = {
  isOn: z.boolean(),
  isUndone: z.boolean(),
  hasManyQuestions: z.boolean(),
  filledAt: z.string().nullable(),
}

const planAutomation = z.discriminatedUnion('status', [
  z.object({ status: z.literal('divided'), ...settings }),
  z.object({
    status: z.literal('waiting'),
    readyOn: z.string().nullable(),
    ...settings,
  }),
  z.object({
    status: z.literal('needs_balance'),
    withoutBalance: z.array(z.string()),
    ...settings,
  }),
  z.object({
    status: z.enum(['ready', 'short']),
    moneyNow: z.number().nullable(),
    months: z.number(),
    left: z.number(),
    pockets: z.array(draftPocket),
    ...settings,
  }),
])

export type PlanAutomation = z.infer<typeof planAutomation>
export type MoneyDraft = Extract<PlanAutomation, { pockets: unknown }>
export type DraftPocket = MoneyDraft['pockets'][number]

export async function fetchPlanAutomation(): Promise<PlanAutomation> {
  return planAutomation.parse(await unwrap(supabase.rpc('plan_automation')))
}

export function acceptMoneyDraft() {
  return unwrap(supabase.rpc('use_money_draft', { p_today: toDateKey(new Date()) }))
}

export function undoMoneyPlan() {
  return unwrap(supabase.rpc('undo_money_plan'))
}

export function setPlanFilling(isOn: boolean) {
  return unwrap(supabase.rpc('set_plan_filling', { p_is_on: isOn }))
}
