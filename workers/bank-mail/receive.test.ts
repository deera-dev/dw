import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { receive } from './receive'
import { sampleMail, table } from './sample-mail'

const env = {
  SUPABASE_URL: 'https://example.test',
  SUPABASE_KEY: 'public-key',
  MAIL_KEY: 'mail-key',
  CONFIRM_TO: 'orang@example.com',
  SENDERS:
    '{"tagihan@net.example":{"reads":"bill","label":"Internet Contoh"},"toko@bank.example":{"reads":"food"}}',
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

test('sends a bill as facts and hashes, never its text or its links', async () => {
  const html = table({
    'Nomor Pelanggan': '0011223',
    'Tanggal Jatuh Tempo': '21 Desember 2026',
    'Total Tagihan': 'Rp250.000',
    Bayar: 'https://bayar.example/0011223',
  })
  await deliver({ from: 'tagihan@net.example', subject: 'Tagihan Baru', html })
  expect(request.mock.calls.map(([url]) => String(url).split('/').at(-1))).toEqual([
    'record_mail_items',
  ])
  expect(sent().p_mail).toMatchObject({
    told_at: '2026-12-27T05:15:00.000Z',
    food: null,
    items: [
      {
        kind: 'bill',
        state: 'open',
        label: 'Internet Contoh',
        day: '2026-12-21',
        amount: 250_000,
        ref: null,
        customer: expect.stringMatching(/^[\da-f]{64}$/),
      },
    ],
  })
  expect(JSON.stringify(sent())).not.toMatch(/0011223|bayar\.example/)
})

test('a food receipt gives its money and its dishes, each to its own place', async () => {
  const html = receipt('Bank Contoh').replace(
    '<p>Detail',
    '<p>2x nasi contoh</p><p>Rp 25.000</p><p>Detail',
  )
  await deliver({ from: 'Toko Contoh <toko@bank.example>', html })
  const [money, food] = request.mock.calls.map(([, options]) =>
    JSON.parse(String(options?.body)),
  )
  expect(money.p_mail).toMatchObject({ amount: 25_000 })
  expect(food.p_mail).toMatchObject({
    items: [],
    food: { shop: 'Warung Contoh', dishes: ['nasi contoh'], total: 25_000 },
  })
})

test('a mail that fails the sender check is not read at all', async () => {
  const results = 'mx.cloudflare.net; dmarc=fail header.from=net.example'
  const html = table({ 'Jatuh Tempo': '21 Desember 2026' })
  await deliver({ from: 'tagihan@net.example', subject: 'Tagihan Baru', results, html })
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
