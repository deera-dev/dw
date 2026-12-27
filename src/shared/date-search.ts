import { z } from 'zod'

const dateSearch = z.object({ date: z.iso.date().optional().catch(undefined) })

export type DateSearch = { date?: string }

export function readDateSearch(search: Record<string, unknown>): DateSearch {
  const { date } = dateSearch.parse(search)
  return date ? { date } : {}
}
