import { useLocation } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useMoneyPlan } from '@/features/finance/plan/use-plan'
import { useShopping } from '@/features/meals/shopping/use-shopping'
import { useTodayMeals } from '@/features/meals/use-meals'
import { useTodayReminders } from '@/features/reminders/use-reminders'
import { usePlans } from '@/features/travel/use-travel'
import { daysBetween, toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useNow } from '@/shared/use-now'
import { dayPartOf, splitByTime } from '../home/day-part'
import { menuOf } from '../home/day-row'
import { type CatNews, CatSpot } from './cat-spot'
import { ExerciseCat } from './exercise-cat'
import { readPocketNews } from './pocket-news'

const text = messages.cats
const WAKES_AT = 5
const SLEEPS_AT = 22
const UPSET = ['stern', 'hissing']

function MoneyCat({ path, isPastMonth }: { path: string; isPastMonth: boolean }) {
  const { data: plan } = useMoneyPlan()
  const pocketId = /^\/money\/plan\/(.+)$/.exec(path)?.[1]
  const { pocket, ...news } = readPocketNews(plan, pocketId)
  const isAsking = path === '/money/ask'
  if (isPastMonth) return <CatSpot who="joji" mood="calm" subject="money" />
  return (
    <CatSpot
      who="joji"
      subject="money"
      {...news}
      {...(isAsking && { mood: 'thinking' })}
      {...(pocket && { question: text.questions.pocket(pocket) })}
    />
  )
}

function useDayNews(now: Date): CatNews {
  const { data: reminders } = useTodayReminders()
  if (!reminders) return { mood: 'calm' }
  const { length: left } = splitByTime(reminders, now).ahead
  return left > 0
    ? { mood: 'curious', words: text.day.left(left) }
    : { mood: 'happy', words: text.day.free }
}

function HomeCat() {
  const now = useNow()
  const news = useDayNews(now)
  const { data: plan } = useMoneyPlan()
  const { pocket, ...money } = readPocketNews(plan)
  const hour = now.getHours()
  if (hour >= SLEEPS_AT || hour < WAKES_AT) {
    return <CatSpot who="jejen" mood="asleep" subject="day" />
  }
  if (pocket && dayPartOf(now) === 'evening' && UPSET.includes(money.mood)) {
    return (
      <CatSpot
        who="joji"
        subject="money"
        question={text.questions.pocket(pocket)}
        {...money}
      />
    )
  }
  return <CatSpot who="jejen" subject="day" {...news} />
}

function CalendarCat() {
  return <CatSpot who="jejen" subject="day" {...useDayNews(useNow())} />
}

function MealsCat() {
  const { data: meals } = useTodayMeals()
  const dinner = menuOf(meals ?? [], 'malam')
  return dinner ? (
    <CatSpot who="jejen" subject="meals" mood="happy" words={text.meals.dinner(dinner)} />
  ) : (
    <CatSpot who="jejen" subject="meals" mood="curious" words={text.meals.noDinner} />
  )
}

function ShoppingCat() {
  const { items = [] } = useShopping()
  const { length: left } = items.filter((item) => !item.is_done)
  if (items.length === 0) return <CatSpot who="jejen" subject="meals" mood="calm" />
  return left > 0 ? (
    <CatSpot
      who="jejen"
      subject="meals"
      mood="curious"
      words={text.meals.shopping(left)}
    />
  ) : (
    <CatSpot who="jejen" subject="meals" mood="happy" words={text.meals.bought} />
  )
}

function TravelCat() {
  const { data: plans = [] } = usePlans()
  const today = toDateKey(new Date())
  const next = plans
    .flatMap(({ status, destination, planned_date: date }) =>
      status === 'rencana' && date && date >= today ? [{ destination, date }] : [],
    )
    .sort((a, b) => a.date.localeCompare(b.date))[0]
  return next ? (
    <CatSpot
      who="jejen"
      subject="travel"
      mood="happy"
      words={text.travel(next.destination, daysBetween(today, next.date))}
    />
  ) : (
    <CatSpot who="jejen" subject="travel" mood="curious" />
  )
}

const QUIET: Record<string, ReactNode> = {
  '/health': <CatSpot who="jejen" subject="health" mood="calm" />,
  '/health/pregnancy': <CatSpot who="jejen" subject="health" mood="calm" />,
  '/menu': <CatSpot who="jejen" subject="menu" mood="curious" />,
  '/errands': <CatSpot who="jejen" subject="menu" mood="curious" />,
  '/facts': <CatSpot who="jejen" subject="menu" mood="thinking" />,
  '/notes': <CatSpot who="jejen" subject="menu" mood="thinking" />,
  '/documents': <CatSpot who="jejen" subject="menu" mood="calm" />,
  '/map': <CatSpot who="jejen" subject="menu" mood="curious" />,
  '/history': <CatSpot who="joji" subject="menu" mood="thinking" />,
  '/settings/notifications': <CatSpot who="jejen" subject="menu" mood="curious" />,
  '/settings': <CatSpot who="joji" subject="menu" mood="asleep" />,
}

export function ScreenCat() {
  const path = useLocation({ select: ({ pathname }) => pathname.replace(/(.)\/$/, '$1') })
  const isPastMonth = useLocation({
    select: ({ search }) => 'month' in search && Boolean(search.month),
  })
  if (path === '/') return <HomeCat />
  if (path.startsWith('/money')) {
    return <MoneyCat path={path} isPastMonth={isPastMonth} />
  }
  if (path === '/meals/shopping') return <ShoppingCat />
  if (path.startsWith('/meals')) return <MealsCat />
  if (path.startsWith('/calendar')) return <CalendarCat />
  if (path === '/health/exercise') return <ExerciseCat />
  if (path.startsWith('/travel')) return <TravelCat />
  return QUIET[path] ?? null
}
