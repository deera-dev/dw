import { toDateKey } from '@/shared/local-date'
import type { NoteEntry } from './entry'
import { readBody } from './read-body'
import { type NotePerson, readErrand } from './read-errand'
import { readFact } from './read-fact'
import { readMoney } from './read-money'
import { readReminder } from './read-reminder'
import { restoreCase } from './restore-case'

type NoteContext = { now: Date; accountNames: string[]; people?: NotePerson[] }

const BETWEEN_NOTES = /\s*(?:\n|;|, | terus | lalu )\s*/
const SAYS_WHEN = /\b(?:kemarin|tadi|besok|lusa)\b/

function readPart(
  text: string,
  { now, accountNames, people = [] }: NoteContext,
): NoteEntry | null {
  return (
    readBody(text) ??
    readReminder(text, now) ??
    readErrand(text, now, people) ??
    readFact(text, toDateKey(now), people) ??
    readMoney(text, { today: toDateKey(now), accountNames })
  )
}

function withWrittenCase(entry: NoteEntry, note: string): NoteEntry {
  return 'title' in entry && entry.kind !== 'fact'
    ? { ...entry, title: restoreCase(entry.title, note) }
    : entry
}

export function readNote(note: string, context: NoteContext): NoteEntry[] | null {
  const entries = readEntries(note, context)
  return entries?.map((entry) => withWrittenCase(entry, note)) ?? null
}

function readEntries(note: string, context: NoteContext): NoteEntry[] | null {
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
