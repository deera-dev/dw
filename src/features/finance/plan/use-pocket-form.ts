import { useState } from 'react'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { isBetween, readDecimal } from '@/shared/read-number'
import { toAmount } from '../amount-text'
import { frequentCategories } from '../transaction-list'
import { NOT_CHOSEN } from '../use-category-suggestions'
import { useAllTransactions } from '../use-finance'
import {
  freeCategories,
  type Leftover,
  type MoneyPlan,
  type Pocket,
  type PocketKind,
} from './plan'
import { useRemovePocket, useSavePocket } from './use-plan'

export const SHARED = 'shared'

const KNOWN_CATEGORIES = 20
const LAST_DUE_DAY = 31

type Values = {
  name: string
  kind: PocketKind
  owner: string
  leftover: Leftover
  dueDay: string
  target: string
  categories: string[]
}

function valuesOf(pocket: Pocket | undefined): Values {
  return {
    name: pocket?.name ?? '',
    kind: pocket?.kind ?? 'spending',
    owner: pocket?.ownerId ?? SHARED,
    leftover: pocket?.leftover ?? 'return',
    dueDay: pocket?.dueDay ? String(pocket.dueDay) : '',
    target: pocket?.targetAmount ? formatNumber(pocket.targetAmount) : '',
    categories: pocket?.categories ?? [],
  }
}

function isWrongDay(text: string): boolean {
  if (text.trim() === '') return false
  const day = readDecimal(text)
  return day === null || !Number.isInteger(day) || !isBetween(day, 1, LAST_DUE_DAY)
}

export function usePocketForm(plan: MoneyPlan, edited: Pocket | undefined) {
  const [values, setValues] = useState(() => valuesOf(edited))
  const { data: transactions = [] } = useAllTransactions()
  const savePocket = useSavePocket()
  const removePocket = useRemovePocket()

  const others = plan.pockets.filter(({ id }) => id !== edited?.id)
  const ownerId = values.owner === SHARED ? null : values.owner
  const recorded = frequentCategories(
    transactions,
    'pengeluaran',
    KNOWN_CATEGORIES,
  ).filter((category) => category !== NOT_CHOSEN)
  const own = edited?.categories ?? []
  const knownCategories = [
    ...own,
    ...freeCategories(recorded, others, ownerId).filter((name) => !own.includes(name)),
  ]

  function change(patch: Partial<Values>) {
    setValues((current) => ({ ...current, ...patch }))
  }

  function save() {
    const name = values.name.trim()
    if (!name) return messages.plan.nameMissing
    if (others.some((pocket) => pocket.name.toLowerCase() === name.toLowerCase())) {
      return messages.plan.nameTaken
    }
    if (values.kind === 'bill' && isWrongDay(values.dueDay)) {
      return messages.plan.dueDayWrong
    }
    return savePocket.mutateAsync({
      id: edited?.id ?? null,
      name,
      kind: values.kind,
      ownerId,
      leftover: values.kind === 'goal' ? 'carry' : values.leftover,
      dueDay: values.kind === 'bill' ? Number(values.dueDay) || null : null,
      targetAmount: values.kind === 'goal' ? toAmount(values.target) || null : null,
      categories: values.categories.length > 0 ? values.categories : [name],
    })
  }

  return { values, change, knownCategories, save, remove: removePocket.mutateAsync }
}
