import { z } from 'zod'

const monthSearch = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional()
    .catch(undefined),
})

export type MonthSearch = { month?: string }

export function readMonthSearch(search: Record<string, unknown>): MonthSearch {
  const { month } = monthSearch.parse(search)
  return month ? { month } : {}
}
