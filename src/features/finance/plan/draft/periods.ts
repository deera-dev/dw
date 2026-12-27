import { addDays, addMonths, daysBetween } from '@/shared/local-date'

export type Period = { startsOn: string; endsOn: string }

type Income = { type: string; amount: number; transaction_date: string }

const PERIODS_BACK = [1, 2, 3]
const DAYS_MAY_BE_MISSING = 6
const PAYDAY_SPREAD = 3
const FEWEST_PAYDAYS = 2
const LAST_START_DAY = 28

export const dayOf = ({ transaction_date: date }: { transaction_date: string }) =>
  date.slice(0, 10)

const dateIn = (month: string, day: number) => `${month}-${String(day).padStart(2, '0')}`

export function periodAround(date: string, startDay: number): Period {
  const month = date.slice(0, 7)
  const isStarted = Number(date.slice(8)) >= startDay
  const first = isStarted ? month : addMonths(month, -1)
  return {
    startsOn: dateIn(first, startDay),
    endsOn: addDays(dateIn(addMonths(first, 1), startDay), -1),
  }
}

export function completePeriods(
  today: string,
  startDay: number,
  firstRecord: string,
): Period[] {
  const now = periodAround(today, startDay).startsOn.slice(0, 7)
  return PERIODS_BACK.map((back) =>
    periodAround(dateIn(addMonths(now, -back), startDay), startDay),
  ).filter(({ startsOn }) => firstRecord <= addDays(startsOn, DAYS_MAY_BE_MISSING))
}

export function firstCompleteOn(firstRecord: string, startDay: number): string {
  const { startsOn, endsOn } = periodAround(firstRecord, startDay)
  const next = addDays(endsOn, 1)
  return daysBetween(startsOn, firstRecord) <= DAYS_MAY_BE_MISSING
    ? next
    : addDays(periodAround(next, startDay).endsOn, 1)
}

export function findStartDay(transactions: Income[]): number {
  const largest = new Map<string, Income>()
  for (const income of transactions) {
    if (income.type !== 'pemasukan') continue
    const month = dayOf(income).slice(0, 7)
    if (income.amount > (largest.get(month)?.amount ?? 0)) largest.set(month, income)
  }
  const days = [...largest.values()].map((income) => Number(dayOf(income).slice(8)))
  const earliest = Math.min(...days)
  const isSteady = Math.max(...days) - earliest <= PAYDAY_SPREAD
  return days.length >= FEWEST_PAYDAYS && isSteady
    ? Math.min(earliest, LAST_START_DAY)
    : 1
}
