import { z } from 'zod'

export const LONGEST_NOTE = 500
export const LONGEST_PICTURE = 6_000_000
export const MOST_ACCOUNTS = 30
export const MOST_CATEGORIES = 40
export const LONGEST_NAME = 60

const name = z.string().regex(/^[\p{L} ]{1,30}$/u)
const label = z.string().trim().min(1).max(LONGEST_NAME)

export const noteRequest = z.object({
  note: z.string().trim().min(1).max(LONGEST_NOTE),
  now: z.iso.datetime({ local: true, precision: -1 }),
  writer: name,
  partner: name,
})

export const receiptRequest = z.object({
  picture: z.base64().min(1).max(LONGEST_PICTURE),
  today: z.iso.date(),
  accounts: z.array(z.object({ name: label, isCash: z.boolean() })).max(MOST_ACCOUNTS),
  categories: z.object({
    out: z.array(label).max(MOST_CATEGORIES),
    in: z.array(label).max(MOST_CATEGORIES),
  }),
})

export type NoteRequest = z.infer<typeof noteRequest>
export type ReceiptRequest = z.infer<typeof receiptRequest>
