import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { receive } from './receive'
import { sampleMail, table } from './sample-mail'

const env = {
  SUPABASE_URL: 'https://example.test',
  SUPABASE_KEY: 'public-key',
  MAIL_KEY: 'mail-key',
  CONFIRM_TO: 'orang@example.com',
  BANKS:
    '{"contoh@bank.example":"Bank Contoh","toko@bank.example":{"paidWith":"Bank Contoh"}}',
}

const purchase = table({ Status: 'Berhasil', Merchant: 'TOKO CONTOH', Total: 'Rp10.000' })
const request = vi.fn<typeof fetch>()
const forward = vi.fn(async () => undefined)

function deliver(parts: Parameters<typeof sampleMail>[0]) {
  const bytes = new TextEncoder().encode(sampleMail(parts))
  const raw = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes)
      controller.close()
    },
  })
  return receive({ raw, rawSize: bytes.length, forward }, env)
}

const sent = () => JSON.parse(String(request.mock.calls[0]?.[1]?.body))

beforeEach(() => {
  request.mockResolvedValue(new Response('{}'))
  vi.stubGlobal('fetch', request)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

test('sends only what was read, never the mail or its addresses', async () => {
  await deliver({ html: purchase })
  expect(request.mock.calls[0]?.[0]).toBe(
    'https://example.test/rest/v1/rpc/record_bank_mail',
  )
  expect(sent()).toEqual({
    p_key: 'mail-key',
    p_mail: {
      bank: 'Bank Contoh',
      mailbox: expect.stringMatching(/^[\da-f]{64}$/),
      message: expect.stringMatching(/^[\da-f]{64}$/),
      direction: 'out',
      amount: 10_000,
      merchant: 'TOKO CONTOH',
      is_cash: false,
      occurred_at: '2026-12-27T05:15:00.000Z',
    },
  })
})

test('counts a bank mail it cannot read without sending its text', async () => {
  await deliver({ text: 'Kamu belanja Rp50.000 di TOKO CONTOH.' })
  expect(sent().p_mail).toEqual({
    bank: 'Bank Contoh',
    mailbox: expect.any(String),
    message: expect.any(String),
    unread: true,
  })
})

test.each([
  ['a stranger', { from: 'orang@example.com', html: purchase }],
  ['a code', { text: 'Kode OTP 123456 untuk Rp50.000' }],
  ['a login notice', { text: 'Kamu baru saja masuk.' }],
])('sends nothing for %s', async (_, parts) => {
  await deliver(parts)
  expect(request).not.toHaveBeenCalled()
  expect(forward).not.toHaveBeenCalled()
})

const receipt = (method: string, extra = '') =>
  ['Pesanan ID', 'A-CONTOH', 'Pesanan Dari:', 'Warung Contoh']
    .concat(['Detail Pembayaran:', method, 'Anda membayar', 'Rp 25.000,00', extra])
    .map((line) => `<p>${line}</p>`)
    .join('')

test('keeps a shop receipt under the bank that paid, once for each order', async () => {
  const from = 'Toko Contoh <toko@bank.example>'
  await deliver({ from, id: '<satu@bank.example>', html: receipt('Bank Contoh') })
  await deliver({ from, id: '<dua@bank.example>', html: receipt('bank contoh', 'Lagi') })
  const [first, second] = request.mock.calls.map(
    ([, options]) => JSON.parse(String(options?.body)).p_mail,
  )
  expect(first).toMatchObject({
    bank: 'Bank Contoh',
    direction: 'out',
    amount: 25_000,
    merchant: 'Warung Contoh',
  })
  expect(second.message).toBe(first.message)
})

test('leaves out a shop receipt paid in another way', async () => {
  const from = 'Toko Contoh <toko@bank.example>'
  await deliver({ from, html: receipt('Dompet Lain') })
  await deliver({ from, html: '<p>Diskon sampai Rp50.000!</p>' })
  expect(request).not.toHaveBeenCalled()
})

test('passes the confirmation of Gmail on to the owner', async () => {
  await deliver({ from: 'forwarding-noreply@google.com' })
  expect(forward).toHaveBeenCalledWith('orang@example.com')
})

test('tries again when the database is away, and says so when it stays away', async () => {
  request.mockResolvedValueOnce(new Response('', { status: 503 }))
  await deliver({ html: purchase })
  expect(request).toHaveBeenCalledTimes(2)
  request.mockResolvedValue(new Response('', { status: 503 }))
  await expect(deliver({ html: purchase })).rejects.toThrow('mail_not_saved')
})
