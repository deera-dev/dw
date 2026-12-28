import { z } from 'zod'
import { noteItem } from '@/features/capture/note-item'
import { changeItem } from '../change/change-item'
import { CATS, MOODS } from './turn'

export const chatAnswer = z.object({
  who: z.enum(CATS),
  mood: z.enum(MOODS),
  say: z.array(z.string()),
  rows: z.array(z.object({ label: z.string(), value: z.string() })),
  items: z.array(noteItem),
  changes: z.array(changeItem),
  move: z
    .object({ from: z.string().nullable(), to: z.string(), amount: z.number() })
    .nullable(),
})

export type ChatAnswer = z.infer<typeof chatAnswer>
