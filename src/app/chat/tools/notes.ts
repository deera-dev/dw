import { z } from 'zod'
import { fetchOpenNotes } from '@/features/capture/notes'
import { toDateKey } from '@/shared/local-date'
import { resemblesText } from '@/shared/match-text'
import { createTool, describeDay } from './tool'

const MOST_FOUND = 10

export const noteTools = [
  createTool({
    name: 'find_notes',
    description:
      'Finds free notes that both of them wrote down, by words in the note, newest first. Use it when they ask about something they once wrote down.',
    input: z.object({ words: z.string() }),
    run: async ({ words }, { now }) =>
      (await fetchOpenNotes())
        .filter(({ body }) => resemblesText(body, words))
        .slice(0, MOST_FOUND)
        .map(({ body, created_at: time }) => ({
          day: describeDay(toDateKey(new Date(time)), now),
          note: body,
        })),
  }),
]
