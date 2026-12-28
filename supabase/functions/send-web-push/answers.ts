import { fromBase64Url, toBase64Url, toBytes } from './encoding.ts'
import type { Answer } from './message.ts'

export type SignedAnswer = {
  person: string
  kind: string
  ref: string
  answer: string
  signature: string
}

type Unsigned = Omit<SignedAnswer, 'signature'>

const HMAC = { name: 'HMAC', hash: 'SHA-256' }

function importSecret(secret: string) {
  return crypto.subtle.importKey('raw', toBytes(secret), HMAC, false, ['sign', 'verify'])
}

const wordsOf = ({ person, kind, ref, answer }: Unsigned) =>
  toBytes(JSON.stringify(['answer', person, kind, ref, answer]))

export async function signAnswer(
  secret: string,
  person: string,
  { kind, ref, answer }: Answer,
): Promise<SignedAnswer> {
  const unsigned = { person, kind, ref, answer }
  const key = await importSecret(secret)
  const signature = await crypto.subtle.sign('HMAC', key, wordsOf(unsigned))
  return { ...unsigned, signature: toBase64Url(new Uint8Array(signature)) }
}

export function readAnswer(value: unknown): SignedAnswer | null {
  if (typeof value !== 'object' || value === null) return null
  const { person, kind, ref, answer, signature } = value as Record<string, unknown>
  if (
    typeof person !== 'string' ||
    typeof kind !== 'string' ||
    typeof ref !== 'string' ||
    typeof answer !== 'string' ||
    typeof signature !== 'string'
  ) {
    return null
  }
  return { person, kind, ref, answer, signature }
}

export async function isGenuine(secret: string, answer: SignedAnswer): Promise<boolean> {
  const key = await importSecret(secret)
  const signature = fromBase64Url(answer.signature)
  return crypto.subtle.verify('HMAC', key, signature, wordsOf(answer))
}
