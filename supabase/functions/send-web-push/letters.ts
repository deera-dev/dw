import { dateKey, dayNumber, HOUR_MS, startOfDay } from './clock.ts'
import {
  billsUntil,
  comingDates,
  incomeLines,
  type Letter,
  line,
  mealsOf,
  newsLines,
  pocketLines,
  questionLines,
  scheduleOf,
  shoppingLines,
  spendingTitle,
  wants,
} from './letter-lines.ts'
import type { Planned } from './planned.ts'

const MORNING_HOUR = 7
const EVENING_HOUR = 20
const BILL_DAYS_AHEAD = 3
const MOST_DAYS_LATE = 14

function morning(letter: Letter): Planned[] {
  const { now, person } = letter
  const today = dayNumber(now)
  const since = new Date(startOfDay(today - 1).getTime() + EVENING_HOUR * HOUR_MS)
  const hasNoHabit = person.needsExercise && person.exerciseHour === null
  const lines = [
    ...line('Jadwal', scheduleOf(letter, today)),
    ...line('Tagihan', billsUntil(letter, -MOST_DAYS_LATE, BILL_DAYS_AHEAD)),
    ...line('Makan', mealsOf(letter, today)),
    ...questionLines(letter),
    ...letter.more.morning,
    ...shoppingLines(letter, since),
    ...line('Sebentar lagi', comingDates(letter)),
    ...newsLines(letter, since),
    ...(hasNoHabit && wants(letter, 'exercise')
      ? ['Olahraga: gerakannya udah siap, tinggal ikutin gambarnya']
      : []),
  ]
  if (lines.length === 0) return []
  return [
    {
      key: `summary:${today}:${MORNING_HOUR}`,
      switch: 'summary',
      who: 'jejen',
      title: 'Rencana hari ini',
      body: lines.join('\n'),
      url: '/',
      isLasting: true,
      hour: MORNING_HOUR,
      until: 12,
    },
  ]
}

function evening(letter: Letter): Planned[] {
  const today = dayNumber(letter.now)
  const since = new Date(startOfDay(today).getTime() + MORNING_HOUR * HOUR_MS)
  const day = dateKey(letter.now)
  const tellsMoney = wants(letter, 'money')
  const asksMissed = tellsMoney && !letter.facts.today.isChecked
  const lines = [
    ...(tellsMoney ? [...pocketLines(letter), ...incomeLines(letter)] : []),
    ...line('Besok', scheduleOf(letter, today + 1)),
    ...line('Tagihan', billsUntil(letter, 0, 1)),
    ...line('Makan besok', mealsOf(letter, today + 1)),
    ...questionLines(letter),
    ...letter.more.evening,
    ...shoppingLines(letter, since),
    ...newsLines(letter, since),
    ...(asksMissed ? ['Ada uang keluar atau masuk yang kelewat? Pencet buat catat'] : []),
  ]
  if (lines.length === 0) return []
  return [
    {
      key: `summary:${today}:${EVENING_HOUR}`,
      switch: 'summary',
      who: tellsMoney ? 'joji' : 'jejen',
      title: tellsMoney ? spendingTitle(letter) : 'Buat besok',
      body: lines.join('\n'),
      url: asksMissed ? `/money/missed?day=${day}` : tellsMoney ? '/money' : '/',
      isLasting: true,
      ...(asksMissed && {
        answers: [{ label: 'Nggak ada', kind: 'day', ref: day, answer: 'yes' }],
      }),
      hour: EVENING_HOUR,
      until: 24,
    },
  ]
}

export function planLetters(letter: Letter): Planned[] {
  return [...morning(letter), ...evening(letter)]
}
