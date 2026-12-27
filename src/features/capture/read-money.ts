import { addDays } from '@/shared/local-date'
import { AMOUNT_PATTERN, readAmount } from './amount'
import type { MoneyNote } from './entry'
import { findAccountName } from './find-account'
import { isPlainLabel } from './plain-label'
import { readMovedMoney } from './read-moved-money'

const PAID_FROM = /\s+(?:pakai|pake|dari|lewat|via)\s+(.+)$/
const YESTERDAY = /^kemarin\s+|\s+kemarin$/
const JUST_NOW = /^(?:tadi|barusan|hari ini)\s+|\s+(?:tadi|barusan|hari ini)$/
const LABEL_THEN_AMOUNT = new RegExp(`^(.+?)\\s+(${AMOUNT_PATTERN})$`)
const AMOUNT_THEN_LABEL = new RegExp(`^(${AMOUNT_PATTERN})\\s+(?:buat|untuk)\\s+(.+)$`)

type MoneyContext = { today: string; accountNames: string[] }

function readSides(text: string): { label: string; amount: number } | null {
  const [, before, last] = LABEL_THEN_AMOUNT.exec(text) ?? []
  const [, first, after] = AMOUNT_THEN_LABEL.exec(text) ?? []
  const label = before ?? after
  const amount = readAmount(last ?? first ?? '')
  return label && amount ? { label, amount } : null
}

function readDay(text: string, today: string) {
  return {
    date: YESTERDAY.test(text) ? addDays(today, -1) : today,
    said: text.replace(YESTERDAY, '').replace(JUST_NOW, ''),
  }
}

export function readMoney(
  text: string,
  { today, accountNames }: MoneyContext,
): MoneyNote | null {
  const whole = readDay(text, today)
  const moved = readMovedMoney(whole.said, accountNames)
  if (moved) return { kind: 'money', ...moved, date: whole.date }

  const [paidFrom, spokenAccount] = PAID_FROM.exec(text) ?? []
  const accountName = spokenAccount ? findAccountName(spokenAccount, accountNames) : null
  if (spokenAccount && !accountName) return null

  const { date, said } = readDay(paidFrom ? text.slice(0, -paidFrom.length) : text, today)
  const sides = readSides(said)
  const label = sides?.label.replace(/^(?:beli|bayar|jajan) (?=.)/, '')
  if (!sides || !label || !isPlainLabel(label)) return null
  return {
    kind: 'money',
    direction: 'out',
    amount: sides.amount,
    label,
    accountName,
    date,
  }
}
