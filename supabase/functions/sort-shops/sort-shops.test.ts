import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { chooseCategories } from './choose.ts'
import { type Helpers, sortShops } from './handle.ts'

beforeEach(() => {
  vi.stubGlobal('window', undefined)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const shops = [
  { key: 'seribu lentera jakarta', name: 'seribu lentera jakarta' },
  { key: 'awan contoh studio', name: 'awan contoh studio' },
]
const categories = ['Hiburan', 'Rumah']

function answerWith(text: string, stop_reason = 'end_turn') {
  return vi.fn<typeof fetch>(async () =>
    Response.json({ stop_reason, content: [{ type: 'text', text }] }),
  )
}
const choose = (fetch: typeof globalThis.fetch) =>
  chooseCategories({ apiKey: 'sample', model: 'sample', fetch }, shops, categories)

function createHelpers(patch: Partial<Helpers> = {}) {
  return {
    readSecret: vi.fn<Helpers['readSecret']>(async () => 'sample-secret'),
    claim: vi.fn<Helpers['claim']>(async () => ({ shops, categories })),
    choose: vi.fn<Helpers['choose']>(async () => []),
    save: vi.fn<Helpers['save']>(async () => 2),
    ...patch,
  }
}
const wake = (secret?: string) =>
  new Request('https://sample.test', {
    method: 'POST',
    headers: secret ? { 'x-cron-secret': secret } : {},
  })

test('only the names and the categories are sent', async () => {
  const fetch = answerWith('{"answers":[{"number":1,"category":"Hiburan"}]}')
  expect(await choose(fetch)).toEqual([
    { key: 'seribu lentera jakarta', category: 'Hiburan' },
    { key: 'awan contoh studio', category: null },
  ])
  const sent = JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))
  expect(sent.messages).toEqual([
    {
      role: 'user',
      content: '<shops>\n1. seribu lentera jakarta\n2. awan contoh studio\n</shops>',
    },
  ])
  expect(JSON.stringify(sent.output_config)).toContain('"Hiburan","Rumah"')
})

test('an answer outside the list or cut short is thrown away', async () => {
  const wrong = '{"answers":[{"number":1,"category":"Lain"}]}'
  await expect(choose(answerWith(wrong))).rejects.toThrow()
  await expect(choose(answerWith('{}', 'max_tokens'))).rejects.toThrow('stopped')
})

test('nobody without the secret can start it', async () => {
  for (const secret of [undefined, 'wrong']) {
    const helpers = createHelpers()
    expect((await sortShops(wake(secret), helpers)).status).toBe(401)
    expect(helpers.claim).not.toHaveBeenCalled()
  }
  const unset = createHelpers({ readSecret: async () => undefined })
  expect((await sortShops(wake('x'), unset)).status).toBe(401)
})

test('Claude is not asked when no shop is new', async () => {
  const helpers = createHelpers({ claim: async () => ({ shops: [], categories }) })
  await sortShops(wake('sample-secret'), helpers)
  expect(helpers.choose).not.toHaveBeenCalled()
})

test('the answers are saved', async () => {
  const answers = [{ key: 'seribu lentera jakarta', category: 'Hiburan' }]
  const helpers = createHelpers({ choose: async () => answers })
  const response = await sortShops(wake('sample-secret'), helpers)
  expect(await response.json()).toEqual({ sorted: 2 })
  expect(helpers.save).toHaveBeenCalledWith(answers)
})
