import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import type { z } from 'zod'
import { type NoteAnswer, noteAnswer } from './answer.ts'
import { ModelRefusedError } from './model-refused.ts'
import { INSTRUCTIONS, writeMessage } from './prompt.ts'
import { type ReceiptAnswer, receiptAnswer } from './receipt-answer.ts'
import { RECEIPT_INSTRUCTIONS, writeReceiptMessage } from './receipt-prompt.ts'
import type { NoteRequest, ReceiptRequest } from './request.ts'

const WORTH_ANOTHER_TRY = [408, 409, 429]

const NOTE_LIMITS = { waitMs: 20_000, tokens: 3000, effort: 'low' } as const
const RECEIPT_LIMITS = { waitMs: 60_000, tokens: 8000, effort: 'medium' } as const

type Setup = { apiKey: string; model: string; fetch?: typeof fetch }

type Question<Answer> = {
  system: string
  content: Anthropic.MessageParam['content']
  schema: z.ZodType<Answer>
  limits: typeof NOTE_LIMITS | typeof RECEIPT_LIMITS
}

function explain(error: unknown): never {
  const status = error instanceof Anthropic.APIError ? error.status : undefined
  const isRefused = status && status < 500 && !WORTH_ANOTHER_TRY.includes(status)
  throw isRefused ? new ModelRefusedError(status) : error
}

async function ask<Answer>(
  { model, ...options }: Setup,
  { system, content, schema, limits }: Question<Answer>,
): Promise<Answer> {
  const client = new Anthropic({ ...options, timeout: limits.waitMs, maxRetries: 0 })
  const reply = await client.messages
    .parse({
      model,
      max_tokens: limits.tokens,
      system,
      messages: [{ role: 'user', content }],
      output_config: { effort: limits.effort, format: zodOutputFormat(schema) },
    })
    .catch(explain)
  if (reply.stop_reason !== 'end_turn' || !reply.parsed_output) {
    throw new Error(`Claude stopped with ${reply.stop_reason}`)
  }
  return reply.parsed_output
}

export function askAboutNote(setup: Setup, request: NoteRequest): Promise<NoteAnswer> {
  return ask(setup, {
    system: INSTRUCTIONS,
    content: writeMessage(request),
    schema: noteAnswer,
    limits: NOTE_LIMITS,
  })
}

export function askAboutReceipt(
  setup: Setup,
  { picture, ...details }: ReceiptRequest,
): Promise<ReceiptAnswer> {
  return ask(setup, {
    system: RECEIPT_INSTRUCTIONS,
    content: [
      {
        type: 'image',
        source: { type: 'base64', media_type: 'image/jpeg', data: picture },
      },
      { type: 'text', text: writeReceiptMessage(details) },
    ],
    schema: receiptAnswer,
    limits: RECEIPT_LIMITS,
  })
}
