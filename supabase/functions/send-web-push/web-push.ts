import { type Bytes, fromBase64Url, join, toBase64Url, toBytes } from './encoding.ts'

export type KeyPair = { publicKey: string; privateKey: string }
export type PushTarget = { endpoint: string; p256dh: string; auth: string }

const CURVE = { name: 'ECDH', namedCurve: 'P-256' }
const SIGNATURE = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }
const RECORD_BYTES = 4096
const COORDINATE_BYTES = 32
const LAST_RECORD = new Uint8Array([2])
const HOURS_VALID = 12

function toJwk({ publicKey, privateKey }: KeyPair): JsonWebKey {
  const point = fromBase64Url(publicKey)
  return {
    kty: 'EC',
    crv: 'P-256',
    x: toBase64Url(point.slice(1, 1 + COORDINATE_BYTES)),
    y: toBase64Url(point.slice(1 + COORDINATE_BYTES)),
    d: privateKey,
    ext: true,
  }
}

export async function createKeyPair(): Promise<KeyPair> {
  const pair = (await crypto.subtle.generateKey(CURVE, true, [
    'deriveBits',
  ])) as CryptoKeyPair
  const { x = '', y = '', d = '' } = await crypto.subtle.exportKey('jwk', pair.privateKey)
  const point = join(new Uint8Array([4]), fromBase64Url(x), fromBase64Url(y))
  return { publicKey: toBase64Url(point), privateKey: d }
}

async function derive(secret: Bytes, salt: Bytes, info: Bytes, length: number) {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    key,
    length * 8,
  )
  return new Uint8Array(bits)
}

export async function encrypt(
  text: string,
  { p256dh, auth }: Pick<PushTarget, 'p256dh' | 'auth'>,
  salt: Bytes,
  sender: KeyPair,
): Promise<Bytes> {
  const phonePoint = fromBase64Url(p256dh)
  const senderPoint = fromBase64Url(sender.publicKey)
  const phoneKey = await crypto.subtle.importKey('raw', phonePoint, CURVE, false, [])
  const senderKey = await crypto.subtle.importKey('jwk', toJwk(sender), CURVE, false, [
    'deriveBits',
  ])
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: phoneKey }, senderKey, 256),
  )
  const secret = await derive(
    shared,
    fromBase64Url(auth),
    join(toBytes('WebPush: info\0'), phonePoint, senderPoint),
    32,
  )
  const key = await derive(secret, salt, toBytes('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await derive(secret, salt, toBytes('Content-Encoding: nonce\0'), 12)
  const cipher = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt'])
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce },
    cipher,
    join(toBytes(text), LAST_RECORD),
  )
  const recordSize = new Uint8Array(4)
  new DataView(recordSize.buffer).setUint32(0, RECORD_BYTES)
  return join(
    salt,
    recordSize,
    new Uint8Array([senderPoint.length]),
    senderPoint,
    new Uint8Array(sealed),
  )
}

export async function authorize(
  endpoint: string,
  subject: string,
  keys: KeyPair,
  now: Date,
): Promise<string> {
  const encode = (value: object) => toBase64Url(toBytes(JSON.stringify(value)))
  const expires = Math.floor(now.getTime() / 1000) + HOURS_VALID * 60 * 60
  const claims = { aud: new URL(endpoint).origin, exp: expires, sub: subject }
  const unsigned = `${encode({ typ: 'JWT', alg: 'ES256' })}.${encode(claims)}`
  const key = await crypto.subtle.importKey('jwk', toJwk(keys), SIGNATURE, false, [
    'sign',
  ])
  const signature = await crypto.subtle.sign(SIGNATURE, key, toBytes(unsigned))
  return `vapid t=${unsigned}.${toBase64Url(new Uint8Array(signature))}, k=${keys.publicKey}`
}

export async function sendPush(
  target: PushTarget,
  text: string,
  {
    subject,
    secondsToLive,
    keys,
  }: { subject: string; secondsToLive: number; keys: KeyPair },
): Promise<number> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const response = await fetch(target.endpoint, {
    method: 'POST',
    headers: {
      authorization: await authorize(target.endpoint, subject, keys, new Date()),
      'content-encoding': 'aes128gcm',
      'content-type': 'application/octet-stream',
      ttl: String(secondsToLive),
      urgency: 'high',
    },
    body: await encrypt(text, target, salt, await createKeyPair()),
  })
  await response.body?.cancel()
  return response.status
}
