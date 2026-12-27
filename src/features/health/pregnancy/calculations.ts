import { addDays, daysBetween } from '@/shared/local-date'

const PREGNANCY_DAYS = 280
const DAYS_FROM_OVULATION_TO_PERIOD = 14
const SECOND_TRIMESTER_WEEK = 13
const THIRD_TRIMESTER_WEEK = 27

export type Cycle = {
  day: number
  nextPeriod: string
  daysUntilNextPeriod: number
  ovulation: string
  fertileFrom: string
  fertileTo: string
}

export function computeCycle(lastPeriod: string, length: number, today: string): Cycle {
  const elapsed = daysBetween(lastPeriod, today)
  const cycles = Math.floor(elapsed / length)
  const start = addDays(lastPeriod, cycles * length)
  const nextPeriod = addDays(start, length)
  const ovulation = addDays(nextPeriod, -DAYS_FROM_OVULATION_TO_PERIOD)
  return {
    day: daysBetween(start, today) + 1,
    nextPeriod,
    daysUntilNextPeriod: daysBetween(today, nextPeriod),
    ovulation,
    fertileFrom: addDays(ovulation, -5),
    fertileTo: addDays(ovulation, 1),
  }
}

export type Pregnancy = {
  weeks: number
  days: number
  dueDate: string
  daysUntilDue: number
  trimester: 1 | 2 | 3
  progress: number
}

export function computePregnancy(lastPeriod: string, today: string): Pregnancy {
  const elapsed = Math.max(0, daysBetween(lastPeriod, today))
  const weeks = Math.floor(elapsed / 7)
  const dueDate = addDays(lastPeriod, PREGNANCY_DAYS)
  return {
    weeks,
    days: elapsed % 7,
    dueDate,
    daysUntilDue: daysBetween(today, dueDate),
    trimester: weeks < SECOND_TRIMESTER_WEEK ? 1 : weeks < THIRD_TRIMESTER_WEEK ? 2 : 3,
    progress: Math.min(1, elapsed / PREGNANCY_DAYS),
  }
}
