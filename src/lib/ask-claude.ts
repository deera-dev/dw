import { FunctionsHttpError } from '@supabase/supabase-js'
import { z } from 'zod'
import {
  type ModelRequest,
  modelReply,
} from '../../proposals/note-box/functions/ask-claude/request.ts'
import { supabase } from './supabase'

export type { ModelRequest } from '../../proposals/note-box/functions/ask-claude/request.ts'

const LONGEST_WAIT_MS = { receipt: 70_000, chat: 55_000 }

const failure = z.union([
  z.object({ problem: z.literal('refused'), code: z.number() }),
  z.object({ problem: z.literal('full') }),
])

const toolCall = z.object({
  type: z.literal('tool_use'),
  id: z.string(),
  name: z.string(),
  input: z.unknown(),
})

const textBlock = z.object({ type: z.literal('text'), text: z.string() })

export type AiFailure = z.infer<typeof failure> | { problem: 'unavailable' }
export type ToolCall = z.infer<typeof toolCall>
export type Tool = ModelRequest['tools'][number]

export type Question<Answer> = {
  task: ModelRequest['task']
  system: string
  messages: ModelRequest['messages']
  tools?: Tool[]
  answer: z.ZodType<Answer>
}

type Reply<Answer> =
  | { answer: Answer }
  | {
      calls: ToolCall[]
      content: Extract<ModelRequest['messages'][number]['content'], object[]>
    }
  | AiFailure

const AWAY: AiFailure = { problem: 'unavailable' }

export function toSchema(shape: z.ZodType): ModelRequest['answer'] {
  return { ...z.toJSONSchema(shape), type: 'object' }
}

async function readFailure(error: unknown): Promise<AiFailure> {
  const body =
    error instanceof FunctionsHttpError
      ? await error.context.json().catch(() => null)
      : null
  return failure.safeParse(body).data ?? AWAY
}

function parseText(text: string | undefined): unknown {
  try {
    return JSON.parse(text ?? '')
  } catch {
    return null
  }
}

export async function askClaude<Answer>({
  tools = [],
  answer,
  ...question
}: Question<Answer>): Promise<Reply<Answer>> {
  const body: ModelRequest = { ...question, tools, answer: toSchema(answer) }
  const { data, error } = await supabase.functions.invoke('ask-claude', {
    body,
    timeout: LONGEST_WAIT_MS[question.task],
  })
  if (error) return readFailure(error)
  const reply = modelReply.safeParse(data).data
  if (!reply) return AWAY
  const { stopReason, content } = reply
  if (stopReason === 'tool_use') {
    const calls = content.flatMap((block) => toolCall.safeParse(block).data ?? [])
    return calls.length > 0 ? { calls, content } : AWAY
  }
  const written = content.flatMap((block) => textBlock.safeParse(block).data ?? []).at(-1)
  const read = answer.safeParse(parseText(written?.text))
  return read.success ? { answer: read.data } : AWAY
}
