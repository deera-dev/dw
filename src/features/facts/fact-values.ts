import {
  type FactKind,
  guessRule,
  hasDate,
  holdsNumber,
  monthsLater,
} from '@/shared/household-fact'
import { messages } from '@/shared/messages'
import type { Fact } from './api'

const text = messages.facts

export type FactValues = {
  title: string
  kind: FactKind
  detail: string
  due: string
  last: string
  repeat: number | null
}

export function valuesOf(fact: Fact | undefined, title: string): FactValues {
  const rule = guessRule(title)
  return {
    title: fact?.title ?? title,
    kind: fact?.kind ?? rule.kind,
    detail: fact?.detail ?? '',
    due: fact?.due_on ?? '',
    last: fact?.last_done_on ?? '',
    repeat: fact ? fact.repeat_months : rule.repeatMonths,
  }
}

export function findProblem({ title, kind, detail, due, last }: FactValues) {
  if (!title.trim()) return text.titleMissing
  if (holdsNumber(title, detail)) return text.noNumbers
  if (kind === 'size' && !detail.trim()) return text.detailMissing
  if (kind === 'document' && !due) return text.dateMissing
  if (hasDate(kind) && !due && !last) return text.dateMissing
  return null
}

export function toRow(values: FactValues, edited: Fact | undefined) {
  const { title, kind, detail, due, last, repeat } = values
  const isDated = hasDate(kind)
  const isRecounted =
    last !== (edited?.last_done_on ?? '') || repeat !== (edited?.repeat_months ?? null)
  const next =
    kind === 'service' && last && repeat && isRecounted ? monthsLater(last, repeat) : due
  const rule = guessRule(title)
  return {
    title: title.trim(),
    kind,
    detail: detail.trim() || null,
    due_on: isDated && next ? next : null,
    last_done_on: isDated && last ? last : null,
    repeat_months: isDated ? repeat : null,
    remind_days: edited?.remind_days ?? rule.remindDays,
  }
}
