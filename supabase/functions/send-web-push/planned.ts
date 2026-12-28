import type { Message } from './message.ts'

export type Planned = Omit<Message, 'from'> & { hour: number; until: number }

export function inDays(days: number): string {
  if (days < 0) return `kelewat ${-days} hari`
  if (days === 0) return 'hari ini'
  return days === 1 ? 'besok' : `${days} hari lagi`
}
