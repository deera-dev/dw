import PostalMime from 'postal-mime'
import { readMail } from './read-mail'
import { type Banks, bankOf, isForwardingConfirmation } from './sender'
import { readReceipt } from './shop-receipt'

type Env = {
  SUPABASE_URL: string
  SUPABASE_KEY: string
  MAIL_KEY: string
  CONFIRM_TO: string
  BANKS: string
}

type IncomingMail = {
  raw: ReadableStream<Uint8Array>
  rawSize: number
  forward: (address: string) => Promise<unknown>
}

const LARGEST_MAIL = 1_000_000
const TRIES = 3

async function hash(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(bytes)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

async function save(env: Env, mail: Record<string, unknown>) {
  for (let attempt = 1; attempt <= TRIES; attempt += 1) {
    const answer = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/record_bank_mail`, {
      method: 'POST',
      headers: { apikey: env.SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_key: env.MAIL_KEY, p_mail: mail }),
    }).catch(() => null)
    if (answer?.ok) return
    if (answer && answer.status < 500) break
  }
  throw new Error('mail_not_saved')
}

export async function receive(message: IncomingMail, env: Env) {
  if (message.rawSize > LARGEST_MAIL) return
  const mail = await PostalMime.parse(message.raw)
  if (isForwardingConfirmation(mail)) {
    await message.forward(env.CONFIRM_TO)
    return
  }
  const sender = bankOf(mail, JSON.parse(env.BANKS) as Banks)
  const mailbox = mail.to?.length === 1 ? mail.to[0]?.address?.toLowerCase() : null
  if (!sender || !mailbox || !mail.messageId) return
  const isBank = typeof sender === 'string'
  const reading = isBank ? readMail(mail) : readReceipt(mail, sender.paidWith)
  if (reading === 'code' || reading === 'other') return
  const order = typeof reading === 'object' && 'order' in reading ? reading.order : null
  await save(env, {
    bank: isBank ? sender : sender.paidWith,
    mailbox: await hash(mailbox),
    message: await hash(order ? `order ${order}` : mail.messageId),
    ...(reading === 'unread'
      ? { unread: true }
      : {
          direction: reading.direction,
          amount: reading.amount,
          merchant: reading.merchant,
          is_cash: reading.isCash,
          occurred_at: reading.occurredAt,
        }),
  })
}
