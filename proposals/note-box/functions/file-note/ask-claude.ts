import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { type NoteAnswer, noteAnswer } from './answer.ts'
import { ModelRefusedError } from './model-refused.ts'
import { INSTRUCTIONS, writeMessage } from './prompt.ts'
import type { NoteRequest } from './request.ts'

const LONGEST_WAIT_MS = 20_000
const WORTH_ANOTHER_TRY = [408, 409, 429]
const MOST_TOKENS = 3000

type Setup = { apiKey: string; model: string; fetch?: typeof fetch }

function explain(error: unknown): never {
  const status = error instanceof Anthropic.APIError ? error.status : undefined
  const isRefused = status && status < 500 && !WORTH_ANOTHER_TRY.includes(status)
  throw isRefused ? new ModelRefusedError(status) : error
}

export function createClaude({ model, ...options }: Setup) {
  const client = new Anthropic({ ...options, timeout: LONGEST_WAIT_MS, maxRetries: 0 })

  return async (request: NoteRequest): Promise<NoteAnswer> => {
    const reply = await client.messages
      .parse({
        model,
        max_tokens: MOST_TOKENS,
        system: INSTRUCTIONS,
        messages: [{ role: 'user', content: writeMessage(request) }],
        output_config: { effort: 'low', format: zodOutputFormat(noteAnswer) },
      })
      .catch(explain)
    if (reply.stop_reason !== 'end_turn' || !reply.parsed_output) {
      throw new Error(`Claude stopped with ${reply.stop_reason}`)
    }
    return reply.parsed_output
  }
}
