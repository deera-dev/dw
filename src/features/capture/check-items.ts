import { checkItem } from './check-item'
import type { NoteEntry } from './entry'
import type { NoteItem } from './note-item'
import type { NotePerson } from './read-errand'

function tidy(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

export function checkItems(
  note: string,
  items: NoteItem[],
  now: Date,
  people: NotePerson[] = [],
): NoteEntry[] {
  const text = tidy(note)
  const entries: NoteEntry[] = []
  let rest = text.toLowerCase()
  for (const item of items) {
    const quote = tidy(item.quote)
    const start = quote ? rest.indexOf(quote.toLowerCase()) : -1
    if (start < 0) return [{ kind: 'note', body: text }]
    rest = `${rest.slice(0, start)}\n${rest.slice(start + quote.length)}`
    entries.push(checkItem(item, now, people) ?? { kind: 'note', body: quote })
  }
  return entries
}
