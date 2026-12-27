import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { askClaude } from './ask-claude.ts'
import { ModelRefusedError } from './model-refused.ts'
import { sampleReply, sampleRequest } from './sample-request.ts'

beforeEach(() => {
  vi.stubGlobal('window', undefined)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function standIn(answer: object, status = 200) {
  const sent: Record<string, unknown>[] = []
  const setup = {
    apiKey: 'stand-in',
    model: 'stand-in-model',
    fetch: async (_url: unknown, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body)))
      return Response.json(answer, { status })
    },
  }
  return { sent, setup }
}

const message = (stopReason: string) => ({
  id: 'sample',
  type: 'message',
  role: 'assistant',
  model: 'stand-in-model',
  content: sampleReply.content,
  stop_reason: stopReason,
  usage: { input_tokens: 1, output_tokens: 1 },
})

test('the conversation goes to the model with schemas that it accepts', async () => {
  const { sent, setup } = standIn(message('end_turn'))
  expect(await askClaude(setup, sampleRequest)).toEqual(sampleReply)
  expect(sent).toHaveLength(1)
  expect(sent[0]).toMatchObject({
    model: 'stand-in-model',
    max_tokens: 6000,
    system: sampleRequest.system,
    messages: sampleRequest.messages,
    tools: [{ name: 'sample_tool', strict: true }],
    output_config: { effort: 'medium', format: { type: 'json_schema' } },
    cache_control: { type: 'ephemeral' },
  })
  expect(sent[0]).not.toHaveProperty('tool_choice')
  expect(JSON.stringify(sent[0])).not.toMatch(/"(?:pattern|maxLength)":/)
  expect(JSON.stringify(sent[0])).toContain('"additionalProperties":false')
})

test('a receipt is sent once, so nothing of it is kept ready', async () => {
  const { sent, setup } = standIn(message('end_turn'))
  await askClaude(setup, { ...sampleRequest, task: 'receipt', tools: [] })
  expect(sent[0]).not.toHaveProperty('cache_control')
  expect(sent[0]).not.toHaveProperty('tools')
  expect(sent[0]).toMatchObject({ max_tokens: 8000 })
})

test('the wish to use a tool is passed on', async () => {
  const { setup } = standIn(message('tool_use'))
  expect(await askClaude(setup, sampleRequest)).toMatchObject({ stopReason: 'tool_use' })
})

test.each(['max_tokens', 'refusal', 'schema_enforcement_failed'])(
  'an answer that ends with %s is never used',
  async (stopReason) => {
    const { setup } = standIn(message(stopReason))
    await expect(askClaude(setup, sampleRequest)).rejects.toThrow()
  },
)

const failure = { type: 'error', error: { type: 'sample', message: 'sample' } }

test.each([400, 401, 403])('a refusal with %i is told apart', async (status) => {
  const { sent, setup } = standIn(failure, status)
  await expect(askClaude(setup, sampleRequest)).rejects.toEqual(
    new ModelRefusedError(status),
  )
  expect(sent).toHaveLength(1)
})

test.each([429, 500, 529])('a busy model with %i is not a refusal', async (status) => {
  const { setup } = standIn(failure, status)
  await expect(askClaude(setup, sampleRequest)).rejects.not.toBeInstanceOf(
    ModelRefusedError,
  )
})
