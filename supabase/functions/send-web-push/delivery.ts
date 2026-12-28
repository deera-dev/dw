import { type Database, StepError } from './database.ts'
import type { Phone } from './facts.ts'
import { joinMessages, type Message, type Notice, type Parcel } from './message.ts'
import { type KeyPair, type PushTarget, sendPush } from './web-push.ts'

type Sender = { subject: string; keys: KeyPair }

const SECONDS_TO_LIVE = 60 * 60
const MOST_LETTERS = 400
const GONE_STATUSES = [404, 410]

export function push(phone: PushTarget, notice: Notice, sender: Sender) {
  const { key, who, title, body, url } = notice
  const text = { key, who, title, body: body.slice(0, MOST_LETTERS), url }
  return sendPush(phone, JSON.stringify(text), {
    ...sender,
    secondsToLive: SECONDS_TO_LIVE,
  })
}

async function claim(database: Database, phone: Phone, messages: Message[]) {
  const wanted = messages.filter(({ from }) => from.getTime() > Date.parse(phone.since))
  if (wanted.length === 0) return []
  const claimed = await database.ask<{ message_key: string }[]>({
    step: 'claim',
    path: 'push_deliveries?on_conflict=subscription_id,message_key&select=message_key',
    method: 'POST',
    prefer: 'resolution=ignore-duplicates,return=representation',
    body: wanted.map(({ key }) => ({ subscription_id: phone.id, message_key: key })),
  })
  return wanted.filter(({ key }) => claimed.some((row) => row.message_key === key))
}

async function send(
  database: Database,
  phone: Phone,
  { notice, keys }: Parcel,
  sender: Sender,
) {
  const status = await push(phone, notice, sender).catch(() => 0)
  if (GONE_STATUSES.includes(status)) {
    await database.ask({
      step: 'forget',
      path: `push_subscriptions?id=eq.${phone.id}`,
      method: 'DELETE',
    })
  } else if (status < 200 || status >= 300) {
    const list = encodeURIComponent(keys.map((key) => `"${key}"`).join(','))
    await database.ask({
      step: 'release',
      path: `push_deliveries?subscription_id=eq.${phone.id}&message_key=in.(${list})`,
      method: 'DELETE',
    })
    throw new StepError('push', status)
  }
}

export async function deliver(
  database: Database,
  phone: Phone,
  messages: Message[],
  sender: Sender,
): Promise<void> {
  const parcels = joinMessages(await claim(database, phone, messages))
  await Promise.all(parcels.map((parcel) => send(database, phone, parcel, sender)))
}
