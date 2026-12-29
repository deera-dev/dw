import { z } from 'zod'

const daySearch = z.object({ day: z.iso.date().optional().catch(undefined) })

export type DaySearch = { day?: string }

export function readDaySearch(search: Record<string, unknown>): DaySearch {
  const { day } = daySearch.parse(search)
  return day ? { day } : {}
}
