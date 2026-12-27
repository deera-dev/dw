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

type Reading = { entries: NoteEntry[]; reason: string | null }

function toClock(date: Date): string {
  return date.toTimeString().slice(0, 5)
}

function describeFailure(failure: AiFailure): string {
  if (failure.problem === 'refused') return messages.capture.aiRefused(failure.code)
  return failure.problem === 'full' ? messages.capture.aiFull : messages.capture.aiAway
}

export function useReading(takeIds: (count: number) => string[]) {
  const people = usePeople()
  const { accounts, transactions, loadBooks, toLine } = useNoteLines()
  const [busy, setBusy] = useState(false)

  async function ask(note: string, now: Date): Promise<Reading> {
    const asNote = (reason: string | null): Reading => ({
      entries: [{ kind: 'note', body: note }],
      reason,
    })
    const writer = people.find(({ isMe }) => isMe)?.name
    const partner = people.find(({ isMe }) => !isMe)?.name
    if (!writer || !partner) return asNote(null)
    const answer = await askAi({
      note,
      now: `${toDateKey(now)}T${toClock(now)}`,
      writer,
      partner,
    }).catch((): AiFailure => ({ problem: 'unavailable' }))
    if ('problem' in answer) return asNote(describeFailure(answer))
    const { entries, leftOver } = checkAnswer(note, answer, now)
    const rest: NoteEntry[] = leftOver ? [{ kind: 'note', body: leftOver }] : []
    return { entries: [...entries, ...rest], reason: null }
  }

  async function read(written: string) {
    setBusy(true)
    const note = written.trim()
    const now = new Date()
    const books = await loadBooks()
    const accountNames = books.accounts.map(({ name }) => name)
    const clear = readNote(note, { now, accountNames })
    const { entries, reason } = clear
      ? { entries: clear, reason: null }
      : await ask(note, now)
    setBusy(false)
    const ids = takeIds(entries.length)
    const lines: NoteLine[] = entries.map((entry, index) =>
      toLine(books, entry, ids[index] ?? ''),
    )
    return { lines, reason }
  }

  return { accounts, transactions, busy, read }
}
