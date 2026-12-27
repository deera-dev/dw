import type { Json, Tables } from '@/lib/database.types'
import { messages } from '@/shared/messages'

const TITLE_KEYS = [
  'name',
  'title',
  'destination',
  'place_name',
  'menu_description',
  'activity',
  'category',
]

const SHARED_MONEY_TABLES = ['transactions', 'accounts']

const text = messages.history

function findTitle(payload: Json): string | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null
  for (const key of TITLE_KEYS) {
    const value = payload[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return null
}

export type Activity = { title: string; detail: string; isShared: boolean }

export function describeActivity(entry: Tables<'activity_log'>): Activity {
  const thing =
    text.things[entry.table_name as keyof typeof text.things] ?? text.something
  const verb = text.actions[entry.action as keyof typeof text.actions] ?? text.changed
  const title = findTitle(entry.payload)
  const isShared = SHARED_MONEY_TABLES.includes(entry.table_name)
  return title
    ? { title, detail: `${verb} ${thing}`, isShared }
    : { title: `${verb} ${thing}`, detail: '', isShared }
}
