import { formatDay, formatMoment, formatMonth, formatRupiah } from '@/shared/format'
import { addDays, daysBetween, toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { MailItem } from './api'

const text = messages.mail
const PARCEL_DAYS = 14
const FINISHED_DAYS = 30
const MOST_FINISHED = 10

export type MailGroups = Record<
  'questions' | 'bills' | 'parcels' | 'visits' | 'finished',
  MailItem[]
>

const byDay = (a: MailItem, b: MailItem) =>
  (a.starts_at ?? a.day ?? a.period ?? '').localeCompare(
    b.starts_at ?? b.day ?? b.period ?? '',
  )

const toldAfter = (item: MailItem, day: string) =>
  toDateKey(new Date(item.told_at)) >= day

export function groupItems(items: MailItem[], today: string): MailGroups {
  const open = items.filter(({ status }) => status === 'open')
  const isAhead = ({ day }: MailItem) => day !== null && day >= today
  return {
    questions: items.filter(({ status }) => status === 'asking'),
    bills: open
      .filter((item) => item.kind === 'bill' && (!item.is_automatic || isAhead(item)))
      .sort(byDay),
    parcels: open.filter(
      (item) => item.kind === 'order' && toldAfter(item, addDays(today, -PARCEL_DAYS)),
    ),
    visits: open
      .filter((item) => !['bill', 'order'].includes(item.kind) && isAhead(item))
      .sort(byDay),
    finished: items
      .filter(({ status }) => ['done', 'cancelled', 'removed'].includes(status))
      .filter((item) => toldAfter(item, addDays(today, -FINISHED_DAYS)))
      .slice(0, MOST_FINISHED),
  }
}

export const nameOf = ({ kind, title, label }: MailItem) =>
  kind === 'bill' ? label : (title ?? label)

export const cashFor = ({ pays_cash, amount }: MailItem) =>
  pays_cash ? (amount ?? 0) : 0

function describeBill(item: MailItem, today: string): string {
  if (!item.day) return text.unpaidMonth(formatMonth((item.period ?? today).slice(0, 7)))
  const day = formatDay(item.day, today)
  if (item.is_automatic) return text.renews(day)
  if (item.day < today) return text.late(daysBetween(item.day, today))
  return item.is_estimated ? text.guessedDue(day) : text.due(day)
}

function describeParcel(item: MailItem, today: string): string {
  const cash = cashFor(item)
  return [
    item.day ? text.arrives(formatDay(item.day, today)) : text.onTheWay,
    cash > 0 && text.cash(formatRupiah(cash)),
  ]
    .filter(Boolean)
    .join(' · ')
}

export function whenOf({ starts_at, day }: MailItem, today: string): string | null {
  if (starts_at) return formatMoment(starts_at, today)
  return day && formatDay(day, today)
}

export function describeItem(item: MailItem, today: string): string {
  const { kind, status, place } = item
  if (status === 'cancelled' || status === 'removed') return text.states[status]
  if (status === 'done') return kind === 'order' ? text.states.order : text.states.bill
  if (kind === 'bill') return describeBill(item, today)
  if (kind === 'order') return describeParcel(item, today)
  return [whenOf(item, today), place].filter(Boolean).join(' · ')
}
