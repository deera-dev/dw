import { useMoneyPlan } from './plan/use-plan'
import { frequentCategories } from './transaction-list'
import { useAllTransactions } from './use-finance'

const FREQUENT = 6
const MOST_SUGGESTIONS = 12

export const NOT_CHOSEN = 'Belum dipilih'

export function useCategorySuggestions(type: string): string[] {
  const { data: transactions = [] } = useAllTransactions()
  const { data: plan } = useMoneyPlan()
  const planned =
    type === 'pengeluaran'
      ? (plan?.pockets.flatMap(({ categories }) => categories) ?? [])
      : []
  return [...new Set([...frequentCategories(transactions, type, FREQUENT), ...planned])]
    .filter((category) => category !== NOT_CHOSEN)
    .slice(0, MOST_SUGGESTIONS)
}
