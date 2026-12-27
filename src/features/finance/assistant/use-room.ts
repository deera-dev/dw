import { hasPlan } from './advice'
import { useAdvice } from './use-assistant'

export function useRoom(category: string): number | null {
  const { data: advice } = useAdvice({ name: category, price: 1, category })
  if (!advice || !hasPlan(advice) || advice.verdict === 'unknown') return null
  return Math.max(advice.room, 0)
}
