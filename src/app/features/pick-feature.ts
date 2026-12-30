import type { FeatureId } from './catalog'
import type { Shown } from './seen-features'

export type Moment = {
  hasMenu: boolean
  hasDinner: boolean
  isMoneyFresh: boolean
  isAfternoon: boolean
  hasMap: boolean
}

const USUAL_ORDER: FeatureId[] = [
  'chat',
  'errands',
  'facts',
  'shopping',
  'ask',
  'plan',
  'exercise',
  'reminders',
  'dates',
  'documents',
  'recipes',
  'meals',
  'summary',
  'automation',
  'travel',
  'places',
  'body',
  'notes',
  'accounts',
  'calendar',
  'money',
  'history',
  'map',
]

function orderFor(moment: Moment): FeatureId[] {
  const fitting: FeatureId[] = [
    ...(moment.isMoneyFresh ? (['plan', 'ask'] as const) : []),
    ...(moment.hasMenu ? (['shopping'] as const) : []),
    ...(moment.hasDinner ? [] : (['recipes'] as const)),
    ...(moment.isAfternoon ? (['exercise'] as const) : []),
  ]
  return [...new Set([...fitting, ...USUAL_ORDER])]
}

export function pickFeature(
  seen: { known: string[]; shown: Shown | null },
  moment: Moment,
  today: string,
): FeatureId | null {
  const isNew = (id: string) => !seen.known.includes(id)
  if (seen.shown?.day === today) {
    const { id } = seen.shown
    return USUAL_ORDER.find((each) => each === id && isNew(each)) ?? null
  }
  const offered = orderFor(moment).filter((id) => id !== 'map' || moment.hasMap)
  return offered.find(isNew) ?? null
}
