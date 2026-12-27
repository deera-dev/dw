import type { NoteAnswer } from '../../../supabase/functions/file-note/answer.ts'
import { checkItem } from './check-item'
import type { NoteEntry } from './entry'

export type Reading = { entries: NoteEntry[]; leftOver: string }

const JOINING = /(?:^|\s)(?:dan|terus|lalu|sama|trus|juga|sekalian|abis itu)(?=\s|$)/gi
const PUNCTUATION = /[\s.,;:!?&+-]+/g

function tidy(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function saysSomething(text: string): boolean {
  return text.replace(JOINING, ' ').replace(PUNCTUATION, '') !== ''
}

export function checkAnswer(note: string, { items }: NoteAnswer, now: Date): Reading {
  const text = tidy(note)
  const entries: NoteEntry[] = []
  const unplaced: string[] = []
  let rest = text
  for (const item of items) {
    const quote = tidy(item.quote)
    const start = quote ? rest.toLowerCase().indexOf(quote.toLowerCase()) : -1
    if (start < 0) return { entries: [], leftOver: text }
    rest = `${rest.slice(0, start)}\n${rest.slice(start + quote.length)}`
    const entry = checkItem(item, now)
    if (entry) entries.push(entry)
    else unplaced.push(quote)
  }
  const forgotten = rest.split('\n').map(tidy).filter(saysSomething)
  return { entries, leftOver: [...unplaced, ...forgotten].join(', ') }
}
