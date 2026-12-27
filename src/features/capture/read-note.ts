import { toDateKey } from '@/shared/local-date'
import type { NoteEntry } from './entry'
import { readBody } from './read-body'
import { readMoney } from './read-money'
import { readReminder } from './read-reminder'

type NoteContext = { now: Date; accountNames: string[] }

const BETWEEN_NOTES = /\s*(?:\n|;|, | terus | lalu )\s*/
const SAYS_WHEN = /\b(?:kemarin|tadi|besok|lusa)\b/

function readPart(text: string, { now, accountNames }: NoteContext): NoteEntry | null {
  return (
    readBody(text) ??
    readReminder(text, now) ??
    readMoney(text, { today: toDateKey(now), accountNames })
  )
}

export function readNote(note: string, context: NoteContext): NoteEntry[] | null {
  const text = note
    .toLowerCase()
    .replace(/[^\S\n]+/g, ' ')
    .replace(/[.!?\s]+$/, '')
    .trim()
  const whole = readPart(text, context)
  if (whole) return [whole]

  const parts = text.split(BETWEEN_NOTES).filter(Boolean)
  const saysWhen = parts.filter((part) => SAYS_WHEN.test(part)).length
  if (parts.length < 2 || (saysWhen > 0 && saysWhen < parts.length)) return null
  const entries = parts.map((part) => readPart(part, context))
  return entries.every((entry) => entry !== null) ? entries : null
}
