import { useState } from 'react'
import { type AiFailure, askAi } from '@/features/capture/ask-ai'
import { checkAnswer } from '@/features/capture/check-answer'
import type { NoteEntry } from '@/features/capture/entry'
import type { NoteLine } from '@/features/capture/note-line'
import { readNote } from '@/features/capture/read-note'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { usePeople } from '@/shared/use-people'
import { useNoteLines } from './use-note-lines'

type Reading = { entries: NoteEntry[]; leftOver: string; problem: string | null }

function toClock(date: Date): string {
  return date.toTimeString().slice(0, 5)
}

function describeFailure(failure: AiFailure): string {
  if (failure.problem === 'refused') return messages.capture.refused(failure.code)
  return failure.problem === 'full' ? messages.capture.full : messages.capture.unclear
}

export function useReading(takeIds: (count: number) => string[]) {
  const people = usePeople()
  const { accounts, transactions, loadBooks, toLine } = useNoteLines()
  const [busy, setBusy] = useState(false)

  async function ask(note: string, now: Date): Promise<Reading> {
    const nothing = { entries: [], leftOver: note, problem: messages.capture.unclear }
    const writer = people.find(({ isMe }) => isMe)?.name
    const partner = people.find(({ isMe }) => !isMe)?.name
    if (!writer || !partner) return nothing
    const answer = await askAi({
      note,
      now: `${toDateKey(now)}T${toClock(now)}`,
      writer,
      partner,
    }).catch((): AiFailure => ({ problem: 'unavailable' }))
    if ('problem' in answer) return { ...nothing, problem: describeFailure(answer) }
    const { entries, leftOver } = checkAnswer(note, answer, now)
    return entries.length > 0 ? { entries, leftOver, problem: null } : nothing
  }

  async function read(note: string) {
    setBusy(true)
    const now = new Date()
    const books = await loadBooks()
    const accountNames = books.accounts.map(({ name }) => name)
    const clear = readNote(note, { now, accountNames })
    const { entries, leftOver, problem } = clear
      ? { entries: clear, leftOver: '', problem: null }
      : await ask(note, now)
    setBusy(false)
    const ids = takeIds(entries.length)
    const lines: NoteLine[] = entries.map((entry, index) =>
      toLine(books, entry, ids[index] ?? ''),
    )
    return { lines, leftOver, problem }
  }

  return { accounts, transactions, busy, read }
}
