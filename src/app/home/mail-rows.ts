import type { MailItem } from '@/features/mail/api'
import { cashFor, groupItems, nameOf } from '@/features/mail/mail-items'
import { formatRupiah } from '@/shared/format'
import { daysBetween } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { DayRowData } from './day-row'

const text = messages.mail
const link = { to: '/mail' } as const
const BILL_DAYS = 3
const LATE_DAYS = 14
const VISIT_DAYS = 14

type Shown = { isTomorrowShown?: boolean; plannedBills?: string[] }

const firstWord = (name: string) => name.trim().toLowerCase().split(/\s+/)[0] ?? ''

export function mailRows(
  items: MailItem[],
  today: string,
  { isTomorrowShown = false, plannedBills = [] }: Shown = {},
): DayRowData[] {
  const planned = new Set(plannedBills.map(firstWord))
  const { questions, bills, parcels, visits } = groupItems(items, today)
  const cash = parcels.reduce((total, item) => total + cashFor(item), 0)
  const daysTo = ({ day }: MailItem) => (day ? daysBetween(today, day) : 0)
  const isNear = (item: MailItem, most: number) => {
    const days = daysTo(item)
    return days !== 0 && days <= most && !(isTomorrowShown && days === 1)
  }
  const dated = (item: MailItem, value: string): DayRowData => {
    const days = daysTo(item)
    return {
      id: item.id,
      label: days < 0 ? text.late(-days) : messages.calendar.daysLeft(days),
      value,
      link,
    }
  }
  return [
    ...(questions.length > 0
      ? [
          {
            id: 'mail-questions',
            label: text.title,
            value: text.toAnswer(questions.length),
            link,
          },
        ]
      : []),
    ...bills
      .filter((item) => !item.is_automatic && !planned.has(firstWord(nameOf(item))))
      .filter((item) => isNear(item, BILL_DAYS) && daysTo(item) >= -LATE_DAYS)
      .map((item) => dated(item, text.pay(nameOf(item)))),
    ...(cash > 0
      ? [
          {
            id: 'mail-cash',
            label: text.parcel,
            value: text.readyCash(formatRupiah(cash)),
            link,
          },
        ]
      : []),
    ...visits
      .filter(({ kind }) => kind !== 'appointment')
      .filter((item) => isNear(item, VISIT_DAYS))
      .map((item) => dated(item, nameOf(item))),
  ]
}
