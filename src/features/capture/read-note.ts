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
  if (parts.length < 2) return null
  const entries = parts.map((part) => readPart(part, context))
  const others = parts.filter((_, index) => entries[index]?.kind !== 'reminder')
  const saysWhen = others.filter((part) => SAYS_WHEN.test(part)).length
  if (saysWhen > 0 && saysWhen < others.length) return null
  return entries.every((entry) => entry !== null) ? entries : null
}
