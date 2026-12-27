import { z } from 'zod'

export const TASKS = ['receipt', 'chat'] as const
export const LONGEST_REQUEST = 6_500_000

const MOST_MESSAGES = 12
const MOST_TOOLS = 20

const block = z.looseObject({ type: z.string() })
const schema = z.looseObject({ type: z.literal('object') })

export const modelRequest = z.object({
  task: z.enum(TASKS),
  system: z.string().min(1).max(20_000),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.union([z.string().min(1), z.array(block).min(1)]),
      }),
    )
    .min(1)
    .max(MOST_MESSAGES),
  tools: z
    .array(z.object({ name: z.string(), description: z.string(), input_schema: schema }))
    .max(MOST_TOOLS),
  answer: schema,
})

export const modelReply = z.object({
  stopReason: z.enum(['end_turn', 'tool_use']),
  content: z.array(block),
})

export type ModelRequest = z.infer<typeof modelRequest>
export type ModelReply = z.infer<typeof modelReply>
