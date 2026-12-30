import { DAY_MS, dayNumber } from './clock.ts'
import { formatRupiah } from './event-messages.ts'
import type { PushPerson } from './facts.ts'

const MONDAY = 4

export type PlanFacts = {
  status: 'divided' | 'waiting' | 'needs_balance' | 'short' | 'ready'
  isOn: boolean
  isUndone: boolean
  filledAt: string | null
  withoutBalance?: string[]
  left?: number
}

export function planLines(now: Date, plan: PlanFacts, person: PushPerson): string[] {
  const { status, isOn, isUndone, filledAt, withoutBalance = [], left = 0 } = plan
  if (filledAt && now.getTime() - Date.parse(filledAt) < DAY_MS) {
    return ['Uang bulan ini udah aku bagi per pos, masih bisa kamu ubah']
  }
  const isWeekly = dayNumber(now) % 7 === MONDAY
  if (!isOn || isUndone || !isWeekly) return []
  if (status === 'needs_balance' && withoutBalance.length > 0) {
    return [`Isi saldo ${withoutBalance.join(', ')} dulu, biar uangnya bisa aku bagi`]
  }
  if (status !== 'short') return []
  return [
    person.hidesAmounts
      ? 'Uang bulan ini belum cukup buat dibagi ke semua pos'
      : `Uang bulan ini belum cukup buat dibagi, kurang ${formatRupiah(-left)}`,
  ]
}
