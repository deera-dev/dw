import type { Direction } from '@/features/finance/signed-amount'
import { messages } from '@/shared/messages'

export type Place = { href: string; overlay?: string }

export type Result = {
  id: string
  title: string
  detail: string
  words: string
  money?: { direction: Direction; amount: number }
} & Place

const text = messages.search.features

const PLACES: Record<keyof typeof text, Place> = {
  addTransaction: { href: '/money', overlay: 'transaction-new' },
  addReminder: { href: '/calendar', overlay: 'reminder-new' },
  addDate: { href: '/calendar/dates', overlay: 'date-new' },
  addWeight: { href: '/health', overlay: 'weight-new' },
  addPressure: { href: '/health', overlay: 'pressure-new' },
  addRecipe: { href: '/meals/recipes', overlay: 'recipe-new' },
  addPlan: { href: '/travel', overlay: 'plan-new' },
  addDream: { href: '/travel/places', overlay: 'place-new' },
  addPlace: { href: '/map', overlay: 'saved-place-new' },
  addAccount: { href: '/money/accounts', overlay: 'account-new' },
  addDocument: { href: '/documents', overlay: 'document-new' },
  addTransfer: { href: '/money', overlay: 'transfer-new' },
  askPurchase: { href: '/money/ask' },
  money: { href: '/money' },
  plan: { href: '/money/plan' },
  addPocket: { href: '/money/plan', overlay: 'pocket-new' },
  review: { href: '/money/review' },
  automation: { href: '/money/automation' },
  summary: { href: '/money/summary' },
  accounts: { href: '/money/accounts' },
  meals: { href: '/meals' },
  shopping: { href: '/meals/shopping' },
  recipes: { href: '/meals/recipes' },
  calendar: { href: '/calendar' },
  reminders: { href: '/calendar/reminders' },
  dates: { href: '/calendar/dates' },
  mail: { href: '/mail' },
  body: { href: '/health' },
  exercise: { href: '/health/exercise' },
  pregnancy: { href: '/health/pregnancy' },
  plans: { href: '/travel' },
  dreams: { href: '/travel/places' },
  map: { href: '/map' },
  errands: { href: '/errands' },
  addErrand: { href: '/errands', overlay: 'errand-new' },
  facts: { href: '/facts' },
  addFact: { href: '/facts', overlay: 'fact-new' },
  notes: { href: '/notes' },
  documents: { href: '/documents' },
  chat: { href: '/chat' },
  history: { href: '/history' },
  profile: { href: '/settings', overlay: 'profile' },
  targets: { href: '/settings', overlay: 'targets' },
  notifications: { href: '/settings/notifications' },
  settings: { href: '/settings' },
}

export const features: Result[] = Object.entries(text).map(([id, [title, words]]) => ({
  id,
  title,
  detail: '',
  words: `${title} ${words}`,
  ...PLACES[id as keyof typeof text],
}))
