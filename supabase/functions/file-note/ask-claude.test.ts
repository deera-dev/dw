import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createClaude } from './ask-claude.ts'

const request = {
  note: 'ketemu <b> teman',
  now: '2027-01-01T14:00',
  writer: 'Denny',
  partner: 'Wulan',
}

beforeEach(() => {
  vi.stubGlobal('window', undefined)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function standIn(text: string, stopReason = 'end_turn') {
  const sent: Record<string, unknown>[] = []
  const ask = createClaude({
    apiKey: 'stand-in',
    model: 'stand-in-model',
    fetch: async (_url, init) => {
      sent.push(JSON.parse(String(init?.body)))
      return Response.json({
        id: 'sample',
        type: 'message',
        role: 'assistant',
        model: 'stand-in-model',
        content: text ? [{ type: 'text', text }] : [],
        stop_reason: stopReason,
        usage: { input_tokens: 1, output_tokens: 1 },
      })
    },
  })
  return { ask, sent }
}

test('sends only the note, the time and two names', async () => {
  const items = [{ kind: 'unplaced', quote: 'ketemu teman' }]
  const { ask, sent } = standIn(JSON.stringify({ items }))
  expect(await ask(request)).toEqual({ items })
  expect(Object.keys(sent[0] ?? {}).sort()).toEqual([
    'max_tokens',
    'messages',
    'model',
    'output_config',
    'system',
  ])
  expect(sent[0]).toMatchObject({ model: 'stand-in-model' })
  const written = JSON.stringify(sent[0]?.messages)
  expect(written).toContain('Jumat 2027-01-01 (today)')
  expect(written).toContain('Kamis 2026-12-31')
  expect(written).toContain('Jumat 2027-01-15')
  expect(written).toContain('ketemu  b> teman')
})

test('asks for a schema that Claude accepts', async () => {
  const { ask, sent } = standIn('{"items":[]}')
  await ask(request)
  const format = JSON.stringify(sent[0]?.output_config)
  expect(format).toContain('"type":"json_schema"')
  expect(format).toContain('anyOf')
  expect(format).not.toMatch(/"(?:oneOf|minimum|maximum|minLength|nullable)"/)
})

test('an answer that stopped early or does not fit is an error', async () => {
  await expect(standIn('', 'refusal').ask(request)).rejects.toThrow()
  await expect(standIn('{"items":[', 'max_tokens').ask(request)).rejects.toThrow()
  const wrong = JSON.stringify({ items: [{ kind: 'delete', quote: 'x' }] })
  await expect(standIn(wrong).ask(request)).rejects.toThrow()
})
