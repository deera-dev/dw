import { formatDate, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Detail } from '@/shared/ui/detail-list'
import { type JudgedAdvice, shortageOf } from './advice'

const text = messages.assistant

function placeOf({ pocketName }: JudgedAdvice): string {
  return pocketName ?? messages.plan.unassigned
}

export function describeVerdict({ verdict, readyOn }: JudgedAdvice): string {
  if (verdict === 'wait' && readyOn)
    return text.waitUntil(formatDate(readyOn).replace(' ', '\u00a0'))
  return { yes: text.yes, wait: text.no, no: text.no, unknown: text.unknown }[verdict]
}

function whyUnknown(advice: JudgedAdvice): string {
  if (advice.reason === 'allocation') return text.notDivided
  if (advice.reason === 'review') return text.tooManyToCheck
  return text.fewRecords(advice.recordDays ?? 0)
}

function whyWait(advice: JudgedAdvice): string {
  const after = formatNumber(advice.leftAfterReady ?? 0)
  const lead = text.short(
    placeOf(advice),
    formatNumber(Math.max(advice.room, 0)),
    formatNumber(shortageOf(advice)),
  )
  const then = advice.pocketId ? text.filledAgain(after) : text.enoughThen
  return `${lead} ${then}`
}

export function describeReasons(advice: JudgedAdvice): string[] {
  const { verdict, price, room, left, endsOn } = advice
  const until = formatDate(endsOn)
  if (verdict === 'unknown') {
    return [
      whyUnknown(advice),
      text.plainLeft(placeOf(advice), formatNumber(left), formatNumber(left - price)),
    ]
  }
  if (verdict === 'yes') {
    return [text.fits(placeOf(advice), formatNumber(room - price), until)]
  }
  const upTo = room > 0 ? [text.allowedNow(formatNumber(room))] : []
  if (verdict === 'wait') return [whyWait(advice), ...upTo]
  const lead = text.short(
    placeOf(advice),
    formatNumber(Math.max(room, 0)),
    formatNumber(shortageOf(advice)),
  )
  const saving = advice.savedOn
    ? [text.savedOn(formatNumber(advice.monthlySpare), formatDate(advice.savedOn))]
    : [text.noSpare]
  return [`${lead} ${text.threeMonths}`, ...saving]
}

export function describeMath(advice: JudgedAdvice): Detail[] {
  const start = advice.pocketId
    ? {
        id: 'left',
        label: text.leftIn(placeOf(advice)),
        value: formatNumber(advice.left),
      }
    : {
        id: 'left',
        label: messages.plan.unassigned,
        value: formatNumber(advice.unassigned),
      }
  const held = advice.held.map(({ category, amount }) => ({
    id: category,
    label: text.stillNeeded(category),
    value: formatNumber(-amount),
  }))
  const over =
    !advice.pocketId && advice.over > 0
      ? [{ id: 'over', label: text.forOverspent, value: formatNumber(-advice.over) }]
      : []
  return [
    start,
    ...held,
    ...over,
    { id: 'room', label: text.room, value: formatNumber(advice.room) },
  ]
}
