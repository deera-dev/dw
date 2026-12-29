export type ItemKind = 'bill' | 'order' | 'trip' | 'event' | 'appointment'
export type ItemState = 'open' | 'done' | 'cancelled'

export type MailItem = {
  kind: ItemKind
  state: ItemState
  label: string
  number: string | null
  part: number
  customer: string | null
  period: string | null
  title: string | null
  day: string | null
  startsAt: string | null
  place: string | null
  amount: number | null
  paysCash: boolean
  repeats: boolean
  isAutomatic: boolean
  choices: string[] | null
}

type Known = Pick<MailItem, 'kind' | 'state' | 'label'> & Partial<MailItem>

const LONGEST_TEXT = 80

const shorten = (text: string | null) => text?.trim().slice(0, LONGEST_TEXT) || null

export function itemOf(known: Known): MailItem {
  const item = {
    number: null,
    part: 0,
    customer: null,
    period: null,
    title: null,
    day: null,
    startsAt: null,
    place: null,
    amount: null,
    paysCash: false,
    repeats: false,
    isAutomatic: false,
    choices: null,
    ...known,
  }
  return {
    ...item,
    label: shorten(item.label) ?? '',
    title: shorten(item.title),
    place: shorten(item.place),
  }
}
