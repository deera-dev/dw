import type { ChangeWish } from '@/features/capture/read-change'
import { addDays, toDateKey } from '@/shared/local-date'

type Moment = { day: string; time: string | null }

const HALF_DAY_MINUTES = 720

function minutesOf(clock: string): number {
  const [hours = 0, minutes = 0] = clock.split(':').map(Number)
  return hours * 60 + minutes
}

function likelyClock({ toTime, otherTime }: ChangeWish, usual: string): string {
  const options = [toTime, otherTime].filter((clock) => clock !== null)
  const distance = (clock: string) => Math.abs(minutesOf(clock) - minutesOf(usual))
  return (
    options.find((clock) => distance(clock) < HALF_DAY_MINUTES / 2) ?? toTime ?? usual
  )
}

export function movedMoment({ day, time }: Moment, wish: ChangeWish): Moment {
  const { toDate, shift } = wish
  if (shift && 'days' in shift) return { day: addDays(day, shift.days), time }
  if (shift && time) {
    const moved = new Date(`${day}T${time}:00`)
    moved.setMinutes(moved.getMinutes() + shift.minutes)
    return { day: toDateKey(moved), time: moved.toTimeString().slice(0, 5) }
  }
  return { day: toDate ?? day, time: time ? likelyClock(wish, time) : wish.toTime }
}
