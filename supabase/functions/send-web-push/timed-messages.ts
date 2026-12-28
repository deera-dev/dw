import { DAY_MS, dayNumber, HOUR_MS, startOfDay } from './clock.ts'
import type { PushPerson } from './facts.ts'
import type { Letter } from './letter-lines.ts'
import { planLetters } from './letters.ts'
import type { Message } from './message.ts'
import { planPockets } from './money-messages.ts'
import type { Planned } from './planned.ts'

const WATER_HOURS = [11, 15]

function planExercise(now: Date, person: PushPerson): Planned[] {
  const hour = person.exerciseHour
  if (!person.needsExercise || hour === null) return []
  return [
    {
      key: `exercise:${dayNumber(now)}`,
      switch: 'exercise',
      who: 'jejen',
      title: 'Waktunya gerak',
      body: 'Gerakannya udah aku siapin.',
      url: '/health/exercise',
      hour,
      until: hour + 2,
    },
  ]
}

function planWater(now: Date, person: PushPerson): Planned[] {
  const hasJustDrunk =
    person.lastDrinkAt !== null &&
    now.getTime() - Date.parse(person.lastDrinkAt) < 2 * HOUR_MS
  if (!person.tracksWater || !person.needsWater || hasJustDrunk) return []
  return WATER_HOURS.map((hour) => ({
    key: `water:${dayNumber(now)}:${hour}`,
    switch: 'water',
    who: 'jejen',
    title: 'Minum dulu yuk',
    body: '',
    url: '/',
    isQuestion: true,
    answers: [{ label: 'Udah minum', kind: 'water', ref: person.id, answer: 'yes' }],
    hour,
    until: hour + 1,
  }))
}

export function planTimed(letter: Letter): Message[] {
  const { now, person, facts } = letter
  const midnight = startOfDay(dayNumber(now)).getTime()
  const sinceMidnight = (now.getTime() - midnight) % DAY_MS
  return [
    ...planLetters(letter),
    ...planPockets(now, facts.pockets),
    ...planExercise(now, person),
    ...planWater(now, person),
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
