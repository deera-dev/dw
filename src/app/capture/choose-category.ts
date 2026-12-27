import type { Transaction } from '@/features/finance/account-balance'
import { NOT_CHOSEN } from '@/features/finance/use-category-suggestions'
import { usualCategory } from '@/features/finance/usual-category'
import { messages } from '@/shared/messages'
import { TYPE_OF } from './match-record'

const SALARY = /\b(?:gaji|payroll|salary)\b/i

export function chooseCategory(
  transactions: Transaction[],
  direction: 'in' | 'out',
  label: string,
  otherwise: string,
): string {
  const usual = usualCategory(transactions, TYPE_OF[direction], label)
  if (usual && usual !== NOT_CHOSEN) return usual
  if (direction === 'in' && SALARY.test(label)) return messages.money.salary
  return otherwise
}
