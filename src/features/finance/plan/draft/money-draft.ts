import { messages } from '@/shared/messages'
import type { MoneyPlan, Pocket, PocketKind } from '../plan'
import {
  completePeriods,
  dayOf,
  findStartDay,
  firstCompleteOn,
  periodAround,
} from './periods'
import { toKey, type Usual, usualSpending } from './usual-spending'

type Transaction = {
  type: string
  amount: number
  category: string
  transaction_date: string
}

export type DraftPocket = {
  pocketId: string | null
  name: string
  kind: PocketKind
  categories: string[]
  dueDay: number | null
  amount: number
  usual: number
}

export type MoneyDraft = {
  startDay: number
  moneyNow: number
  months: number
  pockets: DraftPocket[]
  left: number
}

type Situation = {
  plan: MoneyPlan | null
  transactions: Transaction[]
  moneyNow: number
  today: string
}

const MOST_NEW_POCKETS = 8
const SPENDING_STEP = 10_000
const BILL_STEP = 1_000

const roundUp = (amount: number, step: number) => Math.ceil(amount / step) * step

const isOther = (name: string) => toKey(name) === toKey(messages.plan.draft.other)

function toNewPocket({ category, amount, spentNow, ...usual }: Usual): DraftPocket {
  const dueDay = isOther(category) ? null : usual.dueDay
  const isBill = dueDay !== null
  return {
    pocketId: null,
    name: category,
    kind: isBill ? 'bill' : 'spending',
    categories: [category],
    dueDay,
    amount: roundUp(Math.max(amount, spentNow), isBill ? BILL_STEP : SPENDING_STEP),
    usual: amount,
  }
}

function joinSmallest(pockets: DraftPocket[]): DraftPocket[] {
  const spending = pockets
    .filter(({ kind }) => kind === 'spending')
    .toSorted((a, b) => b.amount - a.amount)
  const bills = pockets
    .filter(({ kind }) => kind === 'bill')
    .toSorted((a, b) => (a.dueDay ?? 0) - (b.dueDay ?? 0))
  if (spending.length <= MOST_NEW_POCKETS) return [...bills, ...spending]
  const named = spending.filter(({ name }) => !isOther(name))
  const kept = named.slice(0, MOST_NEW_POCKETS - 1)
  const rest = [
    ...named.slice(MOST_NEW_POCKETS - 1),
    ...spending.filter(({ name }) => isOther(name)),
  ]
  const joined: DraftPocket = {
    pocketId: null,
    name: messages.plan.draft.other,
    kind: 'spending',
    categories: rest.flatMap(({ categories }) => categories),
    dueDay: null,
    amount: rest.reduce((total, { amount }) => total + amount, 0),
    usual: rest.reduce((total, { usual }) => total + usual, 0),
  }
  return [...bills, ...kept, joined]
}

function refill(pocket: Pocket, usual: Usual[]): DraftPocket {
  const { id, name, kind, categories, dueDay, previousAllocated, spent } = pocket
  const own = usual.filter(({ category }) =>
    categories.some((taken) => toKey(taken) === toKey(category)),
  )
  const spentUsually = own.reduce((total, { amount }) => total + amount, 0)
  const step = kind === 'bill' ? BILL_STEP : SPENDING_STEP
  return {
    pocketId: id,
    name,
    kind,
    categories,
    dueDay,
    amount: Math.max(previousAllocated || roundUp(spentUsually, step), spent),
    usual: kind === 'goal' ? 0 : spentUsually,
  }
}

function firstRecordOf(transactions: Transaction[]): string | null {
  return transactions.reduce<string | null>((first, row) => {
    const day = dayOf(row)
    return first === null || day < first ? day : first
  }, null)
}

export function draftReadyOn({ plan, transactions, today }: Situation): string | null {
  const first = firstRecordOf(transactions)
  if (!first) return null
  const startDay = plan?.monthStartDay ?? findStartDay(transactions)
  const readyOn = firstCompleteOn(first, startDay)
  return readyOn > today ? readyOn : null
}

export function draftMoney(situation: Situation): MoneyDraft | null {
  const { plan, transactions, moneyNow, today } = situation
  if (plan && (plan.isAllocated || today < plan.startsOn || today > plan.endsOn)) {
    return null
  }
  if (!plan && moneyNow <= 0) return null
  const first = firstRecordOf(transactions)
  const startDay = plan?.monthStartDay ?? findStartDay(transactions)
  const periods = first ? completePeriods(today, startDay, first) : []
  const existing = plan?.pockets ?? []
  if (periods.length === 0 && existing.length === 0) return null

  const usual = usualSpending(transactions, periods, periodAround(today, startDay))
  const taken = new Set(existing.flatMap(({ categories }) => categories.map(toKey)))
  const untaken = usual.filter(
    ({ category, amount, spentNow }) =>
      !taken.has(toKey(category)) && Math.max(amount, spentNow) > 0,
  )
  const added = periods.length > 0 ? joinSmallest(untaken.map(toNewPocket)) : []
  const pockets = [...existing.map((pocket) => refill(pocket, usual)), ...added].filter(
    ({ amount }) => amount > 0,
  )
  if (pockets.length === 0) return null

  const spentInAdded = added.length > 0 ? untaken : []
  const toDivide =
    (plan ? plan.unassigned : moneyNow) +
    spentInAdded.reduce((total, { spentNow }) => total + spentNow, 0)
  return {
    startDay,
    moneyNow,
    months: periods.length,
    pockets,
    left: toDivide - pockets.reduce((total, { amount }) => total + amount, 0),
  }
}
