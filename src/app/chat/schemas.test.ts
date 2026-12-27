import { transformJSONSchema } from '@anthropic-ai/sdk/lib/transform-json-schema'
import { expect, test } from 'vitest'
import { receiptAnswer } from '@/features/capture/receipt-answer'
import { toSchema } from '@/lib/ask-claude'
import { chatAnswer } from './answer'
import { CHAT_INSTRUCTIONS } from './prompt'
import { DEFINITIONS } from './run-question'

const LONGEST_INSTRUCTIONS = 20_000

test('the schemas hold nothing that the API refuses', () => {
  const schemas = [
    toSchema(chatAnswer),
    toSchema(receiptAnswer),
    ...DEFINITIONS.map(({ input_schema }) => input_schema),
  ].map(transformJSONSchema)
  for (const schema of schemas) {
    expect(schema).toMatchObject({ type: 'object', additionalProperties: false })
    expect(JSON.stringify(schema)).not.toMatch(
      /"(?:pattern|minimum|maximum|oneOf|not|\$schema)":|\{pattern/,
    )
  }
})

test('every tool has a name of its own and says when to use it', () => {
  const names = DEFINITIONS.map(({ name }) => name)
  expect(new Set(names).size).toBe(names.length)
  for (const { description } of DEFINITIONS)
    expect(description.length).toBeGreaterThan(30)
  expect(CHAT_INSTRUCTIONS.length).toBeLessThan(LONGEST_INSTRUCTIONS)
})
