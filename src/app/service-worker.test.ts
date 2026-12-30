import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { beforeEach, expect, test, vi } from 'vitest'

type Handler = (event: Record<string, unknown>) => void

const handlers: Record<string, Handler> = {}
const showNotification = vi.fn(async (_title: string, _options: object) => undefined)
const openWindow = vi.fn(async (_address: string) => undefined)
const put = vi.fn(async (_address: string, _response: Response) => undefined)
const send = vi.fn(async (_address: string, _options: object) => ({ ok: true }))

const answers = [
  { label: 'Setuju', person: 'wulan', kind: 'purchase', ref: 'one', answer: 'yes' },
  { label: 'Belum dulu', person: 'wulan', kind: 'purchase', ref: 'one', answer: 'no' },
]
const url = '/money/question?purchase=one'

beforeEach(() => {
  vi.clearAllMocks()
  send.mockResolvedValue({ ok: true })
  runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    self: {
      addEventListener: (name: string, handler: Handler) => {
        handlers[name] = handler
      },
      registration: { showNotification },
      clients: { matchAll: async () => [], openWindow },
    },
    caches: { open: async () => ({ put }) },
    fetch: send,
    Response,
  })
})

async function fire(name: string, event: object) {
  const waits: Promise<unknown>[] = []
  handlers[name]?.({ ...event, waitUntil: (wait: Promise<unknown>) => waits.push(wait) })
  await Promise.all(waits)
}

const click = (action: string) =>
  fire('notificationclick', {
    action,
    notification: {
      tag: 'event:1',
      icon: 'icon',
      close: () => undefined,
      data: { url, answers, answerUrl: 'https://example.com/answer' },
    },
  })

test('shows the answers as buttons', async () => {
  await fire('push', {
    data: { json: () => ({ key: 'event:1', who: 'joji', title: 'Kipas', url, answers }) },
  })
  expect(showNotification).toHaveBeenCalledWith(
    'Kipas',
    expect.objectContaining({
      icon: '/notification-joji.png',
      actions: [
        { action: '0', title: 'Setuju' },
        { action: '1', title: 'Belum dulu' },
      ],
    }),
  )
})

test('a tap opens the question', async () => {
  await click('')
  expect(put).toHaveBeenCalledOnce()
  expect(openWindow).toHaveBeenCalledWith(url)
  expect(send).not.toHaveBeenCalled()
})

test('a button answers without opening DW', async () => {
  await click('1')
  const [, options] = send.mock.calls[0] ?? []
  expect(options).toMatchObject({
    body: JSON.stringify({
      answer: { person: 'wulan', kind: 'purchase', ref: 'one', answer: 'no' },
    }),
  })
  expect(openWindow).not.toHaveBeenCalled()
  expect(showNotification).toHaveBeenCalledWith(
    'Belum dulu, udah dicatat',
    expect.objectContaining({ silent: true }),
  )
})

test('an answer that fails opens the question instead', async () => {
  send.mockResolvedValue({ ok: false })
  await click('0')
  expect(openWindow).toHaveBeenCalledWith(url)
})
