import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { type NoteAnswer, noteAnswer } from './answer.ts'
import { INSTRUCTIONS, writeMessage } from './prompt.ts'
import type { NoteRequest } from './request.ts'

const LONGEST_WAIT_MS = 8000
const MOST_TOKENS = 3000

type Setup = { apiKey: string; model: string; fetch?: typeof fetch }

export function createClaude({ model, ...options }: Setup) {
  const client = new Anthropic({ ...options, timeout: LONGEST_WAIT_MS, maxRetries: 0 })

  return async (request: NoteRequest): Promise<NoteAnswer> => {
    const reply = await client.messages.parse({
      model,
      max_tokens: MOST_TOKENS,
      system: INSTRUCTIONS,
      messages: [{ role: 'user', content: writeMessage(request) }],
      output_config: { effort: 'low', format: zodOutputFormat(noteAnswer) },
    })
    if (reply.stop_reason !== 'end_turn' || !reply.parsed_output) {
      throw new Error(`Claude stopped with ${reply.stop_reason}`)
    }
    return reply.parsed_output
  }
}
