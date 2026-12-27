import { toDateKey } from '@/shared/local-date'

export function computeStreakDays(timestamps: string[]): number {
  if (timestamps.length === 0) return 0
  const dayKeys = new Set(timestamps.map((timestamp) => toDateKey(new Date(timestamp))))

  const cursor = new Date()
  cursor.setHours(0, 0, 0, 0)
  if (!dayKeys.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
  }

  let streak = 0
  while (dayKeys.has(toDateKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}
