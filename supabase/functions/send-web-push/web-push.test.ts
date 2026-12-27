import { afterEach, expect, test, vi } from 'vitest'
import { fromBase64Url, toBase64Url, toBytes } from './encoding.ts'
import { createKeyPair, encrypt, sendPush } from './web-push.ts'

afterEach(() => vi.unstubAllGlobals())

test('encrypts the example of RFC 8291 byte for byte', async () => {
  const body = await encrypt(
    'When I grow up, I want to be a watermelon',
    {
      p256dh:
        'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
      auth: 'BTBZMqHH6r4Tts7J_aSIgg',
    },
    fromBase64Url('DGv6ra1nlYgDCS1FRnbzlw'),
    {
      publicKey:
        'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
      privateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
    },
  )
  expect(toBase64Url(body)).toBe(
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
  )
})

test('signs the request so that the push service knows the sender', async () => {
  const post = vi.fn(
    async (_address: string, _request: RequestInit) =>
      new Response(null, { status: 201 }),
  )
  vi.stubGlobal('fetch', post)
  const [keys, phone] = await Promise.all([createKeyPair(), createKeyPair()])
  const status = await sendPush(
    {
      endpoint: 'https://push.example.com/send/one',
      p256dh: phone.publicKey,
      auth: toBase64Url(crypto.getRandomValues(new Uint8Array(16))),
    },
    'Halo',
    { subject: 'https://dw.example.com', secondsToLive: 60, keys },
  )
  expect(status).toBe(201)
  const [, request] = post.mock.calls[0] ?? []
  const { authorization = '' } = (request?.headers ?? {}) as Record<string, string>
  const [, head = '', claims = '', signature = ''] =
    /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=/.exec(authorization) ?? []
  expect(JSON.parse(new TextDecoder().decode(fromBase64Url(claims)))).toMatchObject({
    aud: 'https://push.example.com',
    sub: 'https://dw.example.com',
  })
  const publicKey = await crypto.subtle.importKey(
    'raw',
    fromBase64Url(keys.publicKey),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['verify'],
  )
  const isSigned = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    publicKey,
    fromBase64Url(signature),
    toBytes(`${head}.${claims}`),
  )
  expect(isSigned).toBe(true)
})
