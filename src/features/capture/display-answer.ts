import { z } from 'zod'

const figure = z.number().nullable()

export const displayAnswer = z.union([
  z.object({
    kind: z.literal('pressure'),
    systolic: figure,
    diastolic: figure,
    pulse: figure,
    isPulseShown: z.boolean(),
    isClear: z.boolean(),
  }),
  z.object({ kind: z.literal('weight'), kilograms: figure, isClear: z.boolean() }),
])

export type DisplayAnswer = z.infer<typeof displayAnswer>
