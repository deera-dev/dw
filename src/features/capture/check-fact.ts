import { guessRule, hasDate, holdsNumber, monthsLater } from '@/shared/household-fact'
import { addDays } from '@/shared/local-date'
import { isBetween, isLabel } from './check-values'
import type { FactNote } from './entry'
import type { NoteItem } from './note-item'

const LONGEST_DETAIL = 200
const TWENTY_YEARS = 7305

export function checkFact(
  item: Extract<NoteItem, { kind: 'fact' }>,
  today: string,
): FactNote | null {
  const { title, about, endsOn, lastDoneOn } = item
  const detail = item.detail.trim() || null
  const isDated = hasDate(about)
  const isEndRight =
    endsOn === '' || isBetween(endsOn, addDays(today, -365), addDays(today, TWENTY_YEARS))
  const isLastRight =
    lastDoneOn === '' || isBetween(lastDoneOn, addDays(today, -TWENTY_YEARS), today)
  const isSane =
    isLabel(title) &&
    (detail?.length ?? 0) <= LONGEST_DETAIL &&
    !holdsNumber(title, detail) &&
    (!isDated || endsOn !== '' || lastDoneOn !== '')
  if (!isSane || !isEndRight || !isLastRight) return null
  const { repeatMonths, remindDays } = guessRule(title)
  const last = isDated && lastDoneOn ? lastDoneOn : null
  const isCounted = about === 'service' && last !== null && repeatMonths !== null
  const next = isCounted ? monthsLater(last, repeatMonths) : null
  return {
    kind: 'fact',
    factKind: about,
    title,
    detail,
    dueOn: isDated ? endsOn || next : null,
    lastDoneOn: last,
    repeatMonths: isDated ? repeatMonths : null,
    remindDays,
  }
}
