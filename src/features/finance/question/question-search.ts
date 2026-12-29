import { z } from 'zod'

const questionSearch = z.object({
  entry: z.uuid().optional().catch(undefined),
  purchase: z.uuid().optional().catch(undefined),
  bill: z.uuid().optional().catch(undefined),
})

export type QuestionSearch = { entry?: string; purchase?: string; bill?: string }

export function readQuestionSearch(search: Record<string, unknown>): QuestionSearch {
  const known = Object.entries(questionSearch.parse(search)).filter(([, value]) => value)
  return Object.fromEntries(known)
}
