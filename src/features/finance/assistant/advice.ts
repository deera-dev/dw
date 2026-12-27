import { z } from 'zod'

const sourceSchema = z.object({
  pocketId: z.string().nullable(),
  name: z.string().nullable(),
  left: z.number(),
  reachesOn: z.string().nullable(),
  reachesOnAfter: z.string().nullable(),
})

const unknownWithoutPlan = z.object({
  verdict: z.literal('unknown'),
  reason: z.literal('plan'),
  price: z.number(),
})

const judged = z.object({
  verdict: z.enum(['yes', 'wait', 'no', 'unknown']),
  reason: z.enum(['records', 'allocation', 'review']).nullable(),
  price: z.number(),
  pocketId: z.string().nullable(),
  pocketName: z.string().nullable(),
  pocketKind: z.enum(['spending', 'bill', 'goal']).nullable(),
  unassigned: z.number(),
  over: z.number(),
  left: z.number(),
  held: z.array(z.object({ category: z.string(), amount: z.number() })),
  room: z.number(),
  endsOn: z.string(),
  recordDays: z.number().nullable(),
  readyOn: z.string().nullable(),
  leftAfterReady: z.number().nullable(),
  monthlySpare: z.number(),
  savedOn: z.string().nullable(),
  needsAgreement: z.boolean(),
  sources: z.array(sourceSchema),
})

const adviceSchema = z.union([unknownWithoutPlan, judged])

export type CoverSource = z.infer<typeof sourceSchema>
export type JudgedAdvice = z.infer<typeof judged>
export type Advice = z.infer<typeof adviceSchema>

export type Wish = { name: string; price: number; category: string }

export function readAdvice(answer: unknown): Advice {
  return adviceSchema.parse(answer)
}

export function hasPlan(advice: Advice): advice is JudgedAdvice {
  return advice.reason !== 'plan'
}

export function shortageOf({ price, room }: JudgedAdvice): number {
  return Math.max(price - Math.max(room, 0), 0)
}
