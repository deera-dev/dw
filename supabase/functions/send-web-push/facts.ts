import type { PushTarget } from './web-push.ts'

export type Phone = PushTarget & { id: string; since: string }

export type PushPerson = {
  id: string
  name: string
  exactReminders: boolean
  summary: boolean
  muted: string[]
  quietFrom: string
  quietTo: string
  hidesAmounts: boolean
  tracksWater: boolean
  needsWater: boolean
  lastDrinkAt: string | null
  needsExercise: boolean
  exerciseHour: number | null
  phones: Phone[]
}

export type EventKind =
  | 'transaction'
  | 'transfer'
  | 'review'
  | 'purchase_asking'
  | 'purchase_agreed'
  | 'purchase_declined'
  | 'shopping'
  | 'shopping_done'
  | 'meal'
  | 'reminder'
  | 'trip'
  | 'note'

export type PushEvent = {
  id: number
  kind: EventKind
  ref: string
  actor: string | null
  actorName: string | null
  at: string
  title?: string | null
  amount?: number
  direction?: string
  reason?: string
}

export type PushPocket = {
  id: string
  month: string
  name: string
  kind: string
  planned: number
  spent: number
  dueOn: string | null
  isUsedToday: boolean
}

export type PushMeal = { date: string; type: string; title: string }

export type Occurrence = {
  reminder_id: string
  title: string
  category: string
  is_urgent: boolean
  occurs_at: string
}

export type Facts = {
  people: PushPerson[]
  events: PushEvent[]
  pockets: PushPocket[]
  meals: PushMeal[]
  today: { spent: number; received: number; count: number; isChecked: boolean }
  largeAmount: number | null
  reviewsLeft: number
  shoppingLeft: number
}
