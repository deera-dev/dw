import { Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useMoneyPlan } from '@/features/finance/plan/use-plan'
import { hasGoogleMaps } from '@/features/map/google-maps'
import { useTodayMeals } from '@/features/meals/use-meals'
import { Cat } from '@/shared/cats/cat'
import { daysBetween, toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { useNow } from '@/shared/use-now'
import { dayPartOf } from '../home/day-part'
import { menuOf } from '../home/day-row'
import { FEATURES } from './catalog'
import { pickFeature } from './pick-feature'
import { markKnown, markShown, useSeen } from './seen-features'

const FRESH_MONEY_DAYS = 3
const text = messages.features

export function FeatureIntroduction() {
  const personId = useUserId()
  const now = useNow()
  const today = toDateKey(now)
  const seen = useSeen(personId)
  const { data: meals, isPending: isMealPending } = useTodayMeals()
  const { data: plan, isPending: isPlanPending } = useMoneyPlan()
  const isReady = !isMealPending && !isPlanPending
  const picked = isReady
    ? pickFeature(
        seen,
        {
          hasMenu: (meals ?? []).length > 0,
          hasDinner: Boolean(menuOf(meals ?? [], 'malam')),
          isMoneyFresh: plan
            ? !plan.isAllocated || daysBetween(plan.startsOn, today) < FRESH_MONEY_DAYS
            : false,
          isAfternoon: dayPartOf(now) === 'afternoon',
          hasMap: hasGoogleMaps,
        },
        today,
      )
    : null

  useEffect(() => {
    if (picked && seen.shown?.day !== today)
      markShown(personId, { id: picked, day: today })
  }, [personId, picked, seen.shown, today])

  const feature = FEATURES.find(({ id }) => id === picked)
  if (!feature) return null
  const { id, to, who, title, words } = feature

  return (
    <section aria-label={text.introduction} className="panel mt-3 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Cat who={who} mood="happy" pose="head" alt="" className="size-14 shrink-0" />
        <div className="min-w-0">
          <h2 className="font-bold text-lg leading-tight">{text.tried(title)}</h2>
          <p className="text-muted">{words}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <Link
          to={to}
          className="press flex min-h-13 flex-1 items-center justify-center rounded-full bg-action font-bold text-on-action"
        >
          {text.try}
        </Link>
        <button
          type="button"
          onClick={() => markKnown(personId, id)}
          className="pill min-h-13 flex-1"
        >
          {text.known}
        </button>
      </div>
    </section>
  )
}
