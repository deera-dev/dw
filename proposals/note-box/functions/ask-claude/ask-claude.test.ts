import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { askAboutNote, askAboutReceipt } from './ask-claude.ts'
import { ModelRefusedError } from './model-refused.ts'

const MOST_UNIONS = 16

const request = {
  note: 'ketemu <b> teman',
  now: '2027-01-01T14:00',
  writer: 'Denny',
  partner: 'Wulan',
}

const receiptRequest = {
  picture: 'c2FtcGxl',
  today: '2027-01-01',
  accounts: [
    { name: 'BCA', isCash: false },
    { name: 'Dompet <b>', isCash: true },
  ],
  categories: { out: ['Makan'], in: ['Gaji'] },
}

beforeEach(() => {
  vi.stubGlobal('window', undefined)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function answerWithStatus(status: number) {
  const setup = {
    apiKey: 'stand-in',
    model: 'stand-in-model',
    fetch: async () => Response.json({ type: 'error', error: {} }, { status }),
  }
  return askAboutNote(setup, request)
}

function standIn(text: string, stopReason = 'end_turn') {
  const sent: Record<string, unknown>[] = []
  const setup = {
    apiKey: 'stand-in',
    model: 'stand-in-model',
    fetch: async (_url: unknown, init?: RequestInit) => {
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
  }
  return {
    ask: (note: typeof request) => askAboutNote(setup, note),
    askReceipt: (receipt: typeof receiptRequest) => askAboutReceipt(setup, receipt),
    sent,
  }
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

test('stays within what Claude Haiku 5.5 accepts in a schema', async () => {
  const { ask, sent } = standIn('{"items":[]}')
  await ask(request)
  const schema = JSON.stringify(sent[0]?.output_config)
  const unions = schema.match(/"anyOf"|"type":\[/g) ?? []
  expect(unions.length).toBeLessThanOrEqual(MOST_UNIONS)
  expect(sent[0]?.output_config).toMatchObject({ effort: 'low' })
})

test('a wrong key or request is told apart from a busy server', async () => {
  for (const status of [400, 401, 403]) {
    await expect(answerWithStatus(status)).rejects.toMatchObject({ status })
    await expect(answerWithStatus(status)).rejects.toBeInstanceOf(ModelRefusedError)
  }
  for (const status of [429, 500, 529]) {
    await expect(answerWithStatus(status)).rejects.not.toBeInstanceOf(ModelRefusedError)
  }
})

test('an answer that stopped early or does not fit is an error', async () => {
  await expect(standIn('', 'refusal').ask(request)).rejects.toThrow()
  await expect(standIn('{"items":[', 'max_tokens').ask(request)).rejects.toThrow()
  const wrong = JSON.stringify({ items: [{ kind: 'delete', quote: 'x' }] })
  await expect(standIn(wrong).ask(request)).rejects.toThrow()
})

test('a receipt sends the picture, the day and the names to choose from', async () => {
  const { askReceipt, sent } = standIn('{"transactions":[]}')
  expect(await askReceipt(receiptRequest)).toEqual({ transactions: [] })
  const [message] = (sent[0]?.messages ?? []) as { content: Record<string, unknown>[] }[]
  expect(message?.content[0]).toEqual({
    type: 'image',
    source: { type: 'base64', media_type: 'image/jpeg', data: 'c2FtcGxl' },
  })
  const written = String(message?.content[1]?.text)
  expect(written).toContain('<today>2027-01-01</today>')
  expect(written).toContain('- BCA\n- Dompet  b> (cash)')
  expect(sent[0]?.output_config).toMatchObject({ effort: 'medium' })
})

test('a receipt asks for a schema that Claude accepts', async () => {
  const { askReceipt, sent } = standIn('{"transactions":[]}')
  await askReceipt(receiptRequest)
  const schema = JSON.stringify(sent[0]?.output_config)
  expect(schema).not.toMatch(/"(?:oneOf|minimum|maximum|minLength|nullable)"/)
  const unions = schema.match(/"anyOf"|"type":\[/g) ?? []
  expect(unions.length).toBeLessThanOrEqual(MOST_UNIONS)
})
