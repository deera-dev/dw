import PostalMime, { type Email } from 'postal-mime'
import { saveItems } from './items/save-items'
import type { Settings } from './items/settings'
import { type Database, hash, post } from './post'
import { readMail } from './read-mail'
import { type Banks, bankOf, isForwardingConfirmation, senderOf } from './sender'
import { readReceipt } from './shop-receipt'

type Env = Database & {
  CONFIRM_TO: string
  BANKS: string
  SENDERS: string
}

type IncomingMail = {
  raw: ReadableStream<Uint8Array>
  rawSize: number
  forward: (address: string) => Promise<unknown>
}

const LARGEST_MAIL = 1_000_000

async function saveMoney(env: Env, mail: Email) {
  const sender = bankOf(mail, JSON.parse(env.BANKS) as Banks)
  const mailbox = mail.to?.length === 1 ? mail.to[0]?.address?.toLowerCase() : null
  if (!sender || !mailbox || !mail.messageId) return
  const isBank = typeof sender === 'string'
  const reading = isBank ? readMail(mail) : readReceipt(mail, sender.paidWith)
  if (reading === 'code' || reading === 'other') return
  const order = typeof reading === 'object' && 'order' in reading ? reading.order : null
  await post(env, 'record_bank_mail', {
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

export async function receive(message: IncomingMail, env: Env) {
  if (message.rawSize > LARGEST_MAIL) return
  const mail = await PostalMime.parse(message.raw)
  if (isForwardingConfirmation(mail)) {
    await message.forward(env.CONFIRM_TO)
    return
  }
  const sender = senderOf(mail)
  if (!sender) return
  await saveMoney(env, mail)
  await saveItems(env, mail, sender, JSON.parse(env.SENDERS) as Settings)
}
