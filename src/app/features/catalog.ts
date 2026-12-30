import type { LinkProps } from '@tanstack/react-router'
import type { CatName } from '@/shared/cats/moods'
import { messages } from '@/shared/messages'
import type { IconName } from '@/shared/ui/icon'

const text = messages.features

export type FeatureId = keyof typeof text.items
export type Address = NonNullable<LinkProps['to']>
export type Feature = {
  id: FeatureId
  to: Address
  icon: IconName
  who: CatName
  title: string
  words: string
}
export type FeatureGroup = { id: string; title: string; features: Feature[] }

type Entry = [id: FeatureId, to: Address, icon: IconName]

const ENTRIES: Record<keyof typeof text.groups, Entry[]> = {
  together: [
    ['chat', '/chat', 'chat'],
    ['errands', '/errands', 'check'],
    ['facts', '/facts', 'heart'],
    ['notes', '/notes', 'note'],
    ['documents', '/documents', 'card'],
  ],
  money: [
    ['money', '/money', 'money'],
    ['plan', '/money/plan', 'plan'],
    ['ask', '/money/ask', 'ask'],
    ['summary', '/money/summary', 'chart'],
    ['accounts', '/money/accounts', 'bank'],
    ['automation', '/money/automation', 'auto'],
  ],
  meals: [
    ['meals', '/meals', 'meals'],
    ['shopping', '/meals/shopping', 'cart'],
    ['recipes', '/meals/recipes', 'book'],
  ],
  health: [
    ['body', '/health', 'scale'],
    ['exercise', '/health/exercise', 'exercise'],
    ['pregnancy', '/health/pregnancy', 'baby'],
  ],
  calendar: [
    ['calendar', '/calendar', 'calendar'],
    ['reminders', '/calendar/reminders', 'bell'],
    ['dates', '/calendar/dates', 'cake'],
    ['mail', '/mail', 'mail'],
  ],
  travel: [
    ['travel', '/travel', 'travel'],
    ['places', '/travel/places', 'star'],
    ['map', '/map', 'map'],
  ],
  app: [
    ['history', '/history', 'history'],
    ['settings', '/settings', 'settings'],
  ],
}

export const FEATURE_GROUPS: FeatureGroup[] = Object.entries(ENTRIES).map(
  ([id, entries]) => ({
    id,
    title: text.groups[id as keyof typeof ENTRIES],
    features: entries.map(([feature, to, icon]) => {
      const [title, words] = text.items[feature]
      return {
        id: feature,
        to,
        icon,
        title,
        words,
        who: id === 'money' ? 'joji' : 'jejen',
      }
    }),
  }),
)

export const FEATURES: Feature[] = FEATURE_GROUPS.flatMap(({ features }) => features)
