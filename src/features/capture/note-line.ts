import type { NoteEntry } from './entry'

export type NoteLine = {
  id: string
  entry: NoteEntry
  accountId: string | null
  category: string
}

export const TABLE_OF_KIND = {
  money: 'transactions',
  reminder: 'reminders',
  water: 'water_logs',
  smoking: 'smoking_logs',
  weight: 'weight_logs',
  pressure: 'blood_pressure_logs',
  exercise: 'exercise_logs',
  meal: 'meal_plans',
  importantDate: 'reminders',
  trip: 'travel_plans',
  wish: 'travel_wishlist',
  note: 'notes',
} as const satisfies Record<NoteEntry['kind'], string>
