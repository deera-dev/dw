import type { Email } from 'postal-mime'
import { type Database, hash, post } from '../post'
import type { MailItem } from './item'
import { readItems } from './read-items'
import { type Settings, settingOf } from './settings'

const hashOf = (parts: (string | null)[]) => hash(parts.join('|').toLowerCase())

async function toRow({ number, customer, ...item }: MailItem) {
  return {
    ...item,
    ref: number && (await hashOf([item.kind, item.label, number])),
    customer: customer && (await hashOf(['customer', customer])),
  }
}

export async function saveItems(
  env: Database,
  mail: Email,
  sender: string,
  settings: Settings,
) {
  const setting = settingOf(sender, settings)
  if (!setting) return
  const sentAt = new Date(mail.date ?? Date.now())
  const { items, food } = readItems(mail, setting, settings, sentAt)
  if (items.length === 0 && !food) return
  await post(env, 'record_mail_items', {
    told_at: sentAt.toISOString(),
    items: await Promise.all(items.map(toRow)),
    food,
  })
}
