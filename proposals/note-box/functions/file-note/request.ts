import { z } from 'zod'

export const LONGEST_NOTE = 500

const name = z.string().regex(/^[\p{L} ]{1,30}$/u)

export const noteRequest = z.object({
  note: z.string().trim().min(1).max(LONGEST_NOTE),
  now: z.iso.datetime({ local: true, precision: -1 }),
  writer: name,
  partner: name,
})

export type NoteRequest = z.infer<typeof noteRequest>
