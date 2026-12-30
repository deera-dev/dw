import type { QueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import type { NotePerson } from '@/features/capture/read-errand'
import { type Tool, toSchema } from '@/lib/ask-claude'
import { formatFarDay } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'

export const dayInput = z
  .string()
  .describe('YYYY-MM-DD')
  .refine((written) => z.iso.date().safeParse(written).success)

export type ToolContext = {
  now: Date
  personId: string
  people: NotePerson[]
  queryClient: QueryClient
}

export type ChatTool = {
  definition: Tool
  run: (input: unknown, context: ToolContext) => Promise<unknown>
}

type ToolSetup<Input> = {
  name: string
  description: string
  input: z.ZodType<Input>
  run: (input: Input, context: ToolContext) => Promise<unknown>
}

export function createTool<Input>(setup: ToolSetup<Input>): ChatTool {
  const { name, description, input, run } = setup
  return {
    definition: { name, description, input_schema: toSchema(input) },
    run: async (given, context) => run(input.parse(given), context),
  }
}

export function describeDay(date: string, now: Date): string {
  return `${formatFarDay(date, toDateKey(now))} (${date})`
}
