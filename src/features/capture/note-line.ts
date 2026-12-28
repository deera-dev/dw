import type { TablesUpdate } from '@/lib/database.types'
import type { NoteEntry } from './entry'

export type Doubt = 'amount' | 'parts' | 'date' | 'account' | 'merchant'

export type ReceiptItem = {
  name: string
  listName: string | null
  quantity: number
  unit: 'piece' | 'kg'
  total: number
}

export type Receipt = {
  key: string
  picture: string
  time: string | null
  doubts: Doubt[]
  amounts: number[]
  twin: string | null
  items: ReceiptItem[]
}

export type ReadingDoubt = 'figures' | 'owner' | 'taken'

export type Reading = {
  picture: string
  takenAt: string
  ownerId: string | null
  isNoted: boolean
  doubts: ReadingDoubt[]
}

export type MoneyRecord = {
  entryId: string
  status: 'recorded' | 'merged' | 'transfer' | 'needs_review'
  arePricesLost?: boolean
}

export type ReplacedFact = { id: string; before: TablesUpdate<'household_facts'> }

export type NoteLine = {
  id: string
  entry: NoteEntry
  accountId: string | null
  toAccountId: string | null
  category: string
  receipt: Receipt | null
  reading?: Reading
  twin?: string | null
  replaced?: ReplacedFact
  record: MoneyRecord | null
}

export function twinOf({ receipt, twin }: NoteLine): string | null {
  return receipt?.twin ?? twin ?? null
}

export function pictureOf({ receipt, reading }: NoteLine): string | null {
  return receipt?.picture ?? reading?.picture ?? null
}

export const TABLE_OF_KIND = {
  money: 'transactions',
  reminder: 'reminders',
  errand: 'errands',
  fact: 'household_facts',
  water: 'water_logs',
  smoking: 'smoking_logs',
  weight: 'weight_logs',
  pressure: 'blood_pressure_logs',
  exercise: 'exercise_logs',
  meal: 'meal_plans',
  importantDate: 'reminders',
  trip: 'travel_plans',
  wish: 'travel_wishlist',
  shopping: 'shopping_items',
  note: 'notes',
} as const satisfies Record<NoteEntry['kind'], string>
