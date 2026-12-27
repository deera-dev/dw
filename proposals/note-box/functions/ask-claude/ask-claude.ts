import Anthropic from '@anthropic-ai/sdk'
import { transformJSONSchema } from '@anthropic-ai/sdk/lib/transform-json-schema'
import { ModelRefusedError } from './model-refused.ts'
import { type ModelReply, type ModelRequest, modelReply } from './request.ts'

const WORTH_ANOTHER_TRY = [408, 409, 429]

const LIMITS = {
  receipt: { waitMs: 60_000, tokens: 8000 },
  chat: { waitMs: 45_000, tokens: 6000 },
} as const satisfies Record<ModelRequest['task'], object>

type Setup = { apiKey: string; model: string; fetch?: typeof fetch }

function explain(error: unknown): never {
  const status = error instanceof Anthropic.APIError ? error.status : undefined
  const isRefused = status && status < 500 && !WORTH_ANOTHER_TRY.includes(status)
  throw isRefused ? new ModelRefusedError(status) : error
}

function toStrictTool({ input_schema, ...tool }: ModelRequest['tools'][number]) {
  return {
    ...tool,
    input_schema: transformJSONSchema(input_schema) as Anthropic.Tool.InputSchema,
    strict: true,
  }
}

export async function askClaude(
  { model, ...options }: Setup,
  { task, system, messages, tools, answer }: ModelRequest,
): Promise<ModelReply> {
  const { waitMs, tokens } = LIMITS[task]
  const client = new Anthropic({ ...options, timeout: waitMs, maxRetries: 0 })
  const reply = await client.messages
    .create({
      model,
      max_tokens: tokens,
      system,
      messages: messages as Anthropic.MessageParam[],
      ...(tools.length > 0 && { tools: tools.map(toStrictTool) }),
      output_config: {
        effort: 'medium',
        format: { type: 'json_schema', schema: transformJSONSchema(answer) },
      },
      ...(task === 'chat' && { cache_control: { type: 'ephemeral' as const } }),
    })
    .catch(explain)
  return modelReply.parse({ stopReason: reply.stop_reason, content: reply.content })
}
