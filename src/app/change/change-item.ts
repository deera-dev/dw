import { z } from 'zod'
import { CHANGEABLE, type ChangeWish } from '@/features/capture/read-change'
import { toDateKey } from '@/shared/local-date'

const LONGEST_TITLE = 80
const CLOCK = /^(?:[01]\d|2[0-3]):[0-5]\d$/

export const changeItem = z.object({
  action: z.enum(['change', 'cancel', 'bought']),
  kind: z.enum(CHANGEABLE),
  what: z.string(),
  meal: z.enum(['sarapan', 'siang', 'malam', 'none']),
  onDay: z.string(),
  toDate: z.string(),
  toTime: z.string(),
  otherTime: z.string(),
  toTitle: z.string(),
})

export type ChangeItem = z.infer<typeof changeItem>

const orNull = (written: string, isRight: (text: string) => boolean) =>
  isRight(written.trim()) ? written.trim() : null

const isDay = (text: string) => z.iso.date().safeParse(text).success

export function toChangeWish(item: ChangeItem, now: Date): ChangeWish | null {
  const { action, kind, meal, what, onDay, toDate, toTime, otherTime, toTitle } = item
  const wish: ChangeWish = {
    action,
    kind,
    what: what.trim(),
    meal: meal === 'none' ? null : meal,
    onDay: orNull(onDay, isDay),
    toDate: orNull(toDate, (day) => isDay(day) && day >= toDateKey(now)),
    toTime: orNull(toTime, (time) => CLOCK.test(time)),
    otherTime: orNull(otherTime, (time) => CLOCK.test(time)),
    shift: null,
    toTitle: orNull(toTitle, (title) => title !== '' && title.length <= LONGEST_TITLE),
  }
  const isNamed = wish.what !== '' || (wish.meal !== null && wish.onDay !== null)
  const isChanged = wish.toDate !== null || wish.toTime !== null || wish.toTitle !== null
  return isNamed && (action !== 'change' || isChanged) ? wish : null
}
