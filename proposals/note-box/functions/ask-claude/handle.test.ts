import { expect, test, vi } from 'vitest'
import { type Helpers, handleRequest } from './handle.ts'
import { ModelRefusedError } from './model-refused.ts'
import { LONGEST_REQUEST } from './request.ts'
import { sampleReply, sampleRequest } from './sample-request.ts'

function createHelpers(patch: Partial<Helpers> = {}) {
  return {
    claimCall: vi.fn<Helpers['claimCall']>(async () => 'allowed'),
    ask: vi.fn<Helpers['ask']>(async () => sampleReply),
    ...patch,
  }
}

function post(body: unknown, headers: HeadersInit = { authorization: 'Bearer sample' }) {
  return new Request('https://sample.test', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
}

test('one of the two accounts gets an answer and uses one call', async () => {
  const helpers = createHelpers()
  const response = await handleRequest(post(sampleRequest), helpers)
  expect(await response.json()).toEqual(sampleReply)
  expect(helpers.claimCall).toHaveBeenCalledTimes(1)
  expect(helpers.claimCall).toHaveBeenCalledWith('Bearer sample')
  expect(helpers.ask).toHaveBeenCalledWith(sampleRequest)
})

test('the model is never asked without a signed-in account or a free call', async () => {
  const withoutLogin = createHelpers()
  expect((await handleRequest(post(sampleRequest, {}), withoutLogin)).status).toBe(401)
  expect(withoutLogin.ask).not.toHaveBeenCalled()
  for (const [claim, status] of [
    ['stranger', 401],
    ['full', 429],
  ] as const) {
    const helpers = createHelpers({ claimCall: async () => claim })
    expect((await handleRequest(post(sampleRequest), helpers)).status).toBe(status)
    expect(helpers.ask).not.toHaveBeenCalled()
  }
})

const longPicture = { type: 'image', data: 'a'.repeat(LONGEST_REQUEST) }

test.each([
  ['nothing', null],
  ['another task', { ...sampleRequest, task: 'other' }],
  ['no message', { ...sampleRequest, messages: [] }],
  [
    'an endless conversation',
    { ...sampleRequest, messages: Array(13).fill(sampleRequest.messages[0]) },
  ],
  ['long instructions', { ...sampleRequest, system: 'a'.repeat(20_001) }],
  [
    'a picture that is too large',
    { ...sampleRequest, messages: [{ role: 'user', content: [longPicture] }] },
  ],
])('a request with %s uses no call', async (_name, body) => {
  const helpers = createHelpers()
  expect((await handleRequest(post(body), helpers)).status).toBe(400)
  expect(helpers.claimCall).not.toHaveBeenCalled()
})

test('a model that fails is reported without its details', async () => {
  const helpers = createHelpers({
    ask: async () => {
      throw new Error('sample detail')
    },
  })
  const response = await handleRequest(post(sampleRequest), helpers)
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({ problem: 'unavailable' })
})

test('a request that the model refuses says which code it gave', async () => {
  const helpers = createHelpers({
    ask: async () => {
      throw new ModelRefusedError(401)
    },
  })
  const response = await handleRequest(post(sampleRequest), helpers)
  expect(response.status).toBe(502)
  expect(await response.json()).toEqual({ problem: 'refused', code: 401 })
})
