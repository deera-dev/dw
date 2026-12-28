import type { Lines } from './additions.ts'
import { dayNumber, daysUntil, writeClock } from './clock.ts'
import { capitalize, formatRupiah } from './event-messages.ts'
import type { Facts, Occurrence, PushMeal, PushPerson, PushPocket } from './facts.ts'
import type { MailBill } from './mail-messages.ts'
import { inDays } from './planned.ts'

const MOST_NAMES = 4
const MOST_POCKETS = 3
const NEARLY_SPENT = 0.8
const DAYS_BEFORE_DATE = [7, 1]
const MEAL_ORDER = ['sarapan', 'siang', 'malam']
const IMPORTANT_DATE = 'tanggal_penting'
const APPOINTMENT = 'kontrol_dokter'
const VACCINATION = /\b(?:vaksin|imunisasi)/i

export type Letter = {
  now: Date
  person: PushPerson
  facts: Facts
  occurrences: Occurrence[]
  mailBills: MailBill[]
  more: Lines
}

export function list(names: string[]): string {
  const hidden = names.length - MOST_NAMES
  const shown = names.slice(0, MOST_NAMES).join(', ')
  return hidden > 0 ? `${shown}, dan ${hidden} lagi` : shown
}

export const line = (label: string, names: string[]) =>
  names.length > 0 ? [`${label}: ${list(names)}`] : []

export const wants = ({ person }: Letter, name: string) => !person.muted.includes(name)

const isDate = ({ category, title }: Occurrence) =>
  category === IMPORTANT_DATE || category === APPOINTMENT || VACCINATION.test(title)

const sorted = (occurrences: Occurrence[]) =>
  [...occurrences].sort((a, b) => Date.parse(a.occurs_at) - Date.parse(b.occurs_at))

export function scheduleOf(letter: Letter, day: number): string[] {
  return sorted(letter.occurrences)
    .filter((each) => dayNumber(new Date(each.occurs_at)) === day)
    .filter((each) => !isDate(each) || wants(letter, 'dates'))
    .filter((each) => !isSaidAsBill(letter, each))
    .map(({ title, category, occurs_at: at }) =>
      category === IMPORTANT_DATE ? title : `${writeClock(new Date(at))} ${title}`,
    )
}

export function comingDates(letter: Letter): string[] {
  const today = dayNumber(letter.now)
  if (!wants(letter, 'dates')) return []
  return sorted(letter.occurrences)
    .filter(isDate)
    .map(({ title, occurs_at: at }) => ({
      title,
      days: dayNumber(new Date(at)) - today,
    }))
    .filter(({ days }) => DAYS_BEFORE_DATE.includes(days))
    .map(({ title, days }) => `${title} ${inDays(days)}`)
}

type Bill = { name: string; amount: number; day: string; isAutomatic: boolean }

const firstWord = (name: string) => name.trim().toLowerCase().split(/\s+/)[0] ?? ''

function allBills({ facts, mailBills }: Letter): Bill[] {
  const isPaid = (name: string) =>
    facts.pockets.some(
      (pocket) =>
        pocket.kind === 'bill' &&
        pocket.spent > 0 &&
        firstWord(pocket.name) === firstWord(name),
    )
  const fromMail = mailBills
    .filter(({ name }) => !isPaid(name))
    .map(({ amount, ...bill }) => ({ ...bill, amount: amount ?? 0 }))
  const planned = facts.pockets
    .filter(({ kind, spent, dueOn }) => kind === 'bill' && spent === 0 && dueOn)
    .filter(
      ({ name }) => !fromMail.some((bill) => firstWord(bill.name) === firstWord(name)),
    )
    .map(({ name, planned: amount, dueOn }) => ({
      name,
      amount,
      day: dueOn ?? '',
      isAutomatic: false,
    }))
  return [...fromMail, ...planned]
}

export function billsUntil(letter: Letter, first: number, last: number): string[] {
  if (!wants(letter, 'bills')) return []
  return allBills(letter)
    .map((bill) => ({ ...bill, days: daysUntil(bill.day, letter.now) }))
    .filter(({ days }) => days >= first && days <= last)
    .sort((a, b) => a.days - b.days)
    .map(({ name, amount, days, isAutomatic }) => {
      const money = amount > 0 && !letter.person.hidesAmounts ? formatRupiah(amount) : ''
      const what = isAutomatic ? 'diperpanjang' : ''
      return [name, money, what, inDays(days)].filter(Boolean).join(' ')
    })
}

const isSaidAsBill = (letter: Letter, { category, title }: Occurrence) =>
  category === 'tagihan' &&
  allBills(letter).some(({ name }) => title.toLowerCase().includes(firstWord(name)))

export function mealsOf(letter: Letter, day: number): string[] {
  if (!wants(letter, 'menu')) return []
  const order = ({ type }: PushMeal) => MEAL_ORDER.indexOf(type)
  return letter.facts.meals
    .filter(({ date }) => daysUntil(date, letter.now) + dayNumber(letter.now) === day)
    .sort((a, b) => order(a) - order(b))
    .map(({ type, title }) => `${type} ${title}`)
}

function newsSince(letter: Letter, since: Date) {
  return letter.facts.events.filter(
    ({ actor, at }) => actor !== letter.person.id && Date.parse(at) > since.getTime(),
  )
}

export function shoppingLines(letter: Letter, since: Date): string[] {
  const { shoppingLeft } = letter.facts
  if (!wants(letter, 'shopping')) return []
  const news = newsSince(letter, since)
  if (shoppingLeft === 0) {
    return news.some(({ kind }) => kind === 'shopping_done')
      ? ['Belanja: udah beres semua']
      : []
  }
  const added = news.flatMap(({ kind, title }) =>
    kind === 'shopping' && title ? [title] : [],
  )
  const names = added.length > 0 ? `, baru ${list([...new Set(added)])}` : ''
  return [`Belanja: ${shoppingLeft} belum dibeli${names}`]
}

export function newsLines(letter: Letter, since: Date): string[] {
  if (!wants(letter, 'shared')) return []
  const names = newsSince(letter, since).flatMap(({ kind, title, actorName }) => {
    if (kind === 'reminder') return [`pengingat ${title}`]
    if (kind === 'trip') return [`rencana ke ${title}`]
    if (kind !== 'note') return []
    return [actorName ? `catatan dari ${capitalize(actorName)}` : 'catatan']
  })
  return line('Baru', [...new Set(names)])
}

export function questionLines(letter: Letter): string[] {
  const { reviewsLeft } = letter.facts
  return reviewsLeft > 0 && wants(letter, 'review')
    ? [`Nunggu jawabanmu: ${reviewsLeft} uang`]
    : []
}

function describePocket({ name, planned, spent }: PushPocket, isHidden: boolean): string {
  const left = planned - spent
  if (left <= 0) return `${name} habis`
  if (!isHidden) return `${name} ${formatRupiah(left)}`
  return `${name} ${spent >= planned * NEARLY_SPENT ? 'tinggal dikit' : 'aman'}`
}

export function pocketLines({ person, facts }: Letter): string[] {
  const pockets = facts.pockets
    .filter(({ kind, planned }) => kind === 'spending' && planned > 0)
    .filter(
      ({ isUsedToday, planned, spent }) => isUsedToday || spent >= planned * NEARLY_SPENT,
    )
    .sort((a, b) => b.spent / b.planned - a.spent / a.planned)
    .slice(0, MOST_POCKETS)
  return line(
    'Sisa pos',
    pockets.map((pocket) => describePocket(pocket, person.hidesAmounts)),
  )
}

export function spendingTitle({ person, facts: { today } }: Letter): string {
  if (today.spent === 0) return 'Hari ini nggak ada uang keluar'
  return person.hidesAmounts
    ? 'Rangkuman hari ini'
    : `Hari ini keluar ${formatRupiah(today.spent)}`
}

export function incomeLines({ person, facts: { today } }: Letter): string[] {
  return today.received > 0 && !person.hidesAmounts
    ? [`Masuk: ${formatRupiah(today.received)}`]
    : []
}
