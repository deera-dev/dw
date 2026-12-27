import { DAY_MS, dayNumber, HOUR_MS, startOfDay } from './clock.ts'
import type { Facts, Occurrence, PushPerson } from './facts.ts'
import type { Message } from './message.ts'
import { planPockets } from './money-messages.ts'
import type { Planned } from './planned.ts'
import { planDates, planSummary } from './reminder-messages.ts'

const WATER_HOURS = [10, 13, 16, 19]
const USUAL_EXERCISE_HOUR = 17
const MEAL_ORDER = ['sarapan', 'siang', 'malam']

function planMenu(now: Date, meals: Facts['meals']): Planned[] {
  const base = { switch: 'menu', who: 'jejen', url: '/meals' } as const
  const key = `menu:${dayNumber(now)}`
  if (meals.length > 0) {
    const menu = [...meals]
      .sort((a, b) => MEAL_ORDER.indexOf(a.type) - MEAL_ORDER.indexOf(b.type))
      .map(
        ({ type, title }) => `${type.charAt(0).toUpperCase()}${type.slice(1)}: ${title}`,
      )
    return [
      { ...base, key, title: 'Menu hari ini', body: menu.join('\n'), hour: 9, until: 18 },
    ]
  }
  return [
    {
      ...base,
      key: `${key}:empty`,
      title: 'Malam ini makan apa?',
      body: 'Menunya belum ada. Mau aku pilihin?',
      hour: 15,
      until: 18,
    },
  ]
}

function planBody(now: Date, person: PushPerson): Planned[] {
  const today = dayNumber(now)
  const hour = person.exerciseHour ?? USUAL_EXERCISE_HOUR
  const exercise: Planned = {
    key: `exercise:${today}`,
    switch: 'exercise',
    who: 'jejen',
    title: 'Waktunya gerak',
    body: 'Gerakannya udah aku siapin.',
    url: '/health/exercise',
    hour,
    until: hour + 2,
  }
  const hasJustDrunk =
    person.lastDrinkAt !== null &&
    now.getTime() - Date.parse(person.lastDrinkAt) < 2 * HOUR_MS
  const water = WATER_HOURS.map(
    (start): Planned => ({
      key: `water:${today}:${start}`,
      switch: 'water',
      who: 'jejen',
      title: 'Minum dulu yuk',
      body: '',
      url: '/',
      hour: start,
      until: start + 1,
    }),
  )
  return [
    ...(person.needsExercise ? [exercise] : []),
    ...(person.needsWater && !hasJustDrunk ? water : []),
  ]
}

export function planTimed(
  now: Date,
  person: PushPerson,
  facts: Facts,
  occurrences: Occurrence[],
): Message[] {
  const midnight = startOfDay(dayNumber(now)).getTime()
  const sinceMidnight = (now.getTime() - midnight) % DAY_MS
  return [
    ...planSummary(now, occurrences),
    ...planDates(now, occurrences),
    ...planPockets(now, facts.pockets),
    ...planMenu(now, facts.meals),
    ...planBody(now, person),
  ]
    .filter(
      ({ hour, until }) =>
        sinceMidnight >= hour * HOUR_MS && sinceMidnight < until * HOUR_MS,
    )
    .map(({ hour, until: _until, ...message }) => ({
      ...message,
      from: new Date(midnight + hour * HOUR_MS),
    }))
}
