import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { createStore, useStore } from 'zustand'
import { readNote } from '@/features/capture/read-note'
import { readWish } from '@/features/capture/read-wish'
import { holdsSecret } from '@/shared/holds-secret'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { usePeople } from '@/shared/use-people'
import { useChat } from '../chat/use-chat'
import type { LinesState } from './lines-state'
import { useDraft } from './use-draft'
import { useLines } from './use-lines'
import { useNoteLines } from './use-note-lines'

type BoxState = LinesState & { source: string; noteIds: string[] }

const createBoxStore = () =>
  createStore<BoxState>(() => ({
    lines: [],
    saved: [],
    problem: null,
    source: '',
    noteIds: [],
  }))

export function useNoteBox() {
  const navigate = useNavigate()
  const chat = useChat()
  const people = usePeople()
  const draft = useDraft(useUserId())
  const { loadBooks, toLines } = useNoteLines()
  const [isReading, setIsReading] = useState(false)
  const [store] = useState(createBoxStore)
  const state = useStore(store)
  const box = useLines({
    review: 'note-review',
    store: { state, read: store.getState, change: (patch) => store.setState(patch) },
    onSaved: () => {
      const { source, noteIds } = store.getState()
      box.markNotes(noteIds, true)
      if (draft.text === source) draft.write('')
    },
    onUndone: () => box.markNotes(store.getState().noteIds, false),
  })
  const busy = isReading || box.busy

  async function readLines(text: string) {
    setIsReading(true)
    try {
      const books = await loadBooks()
      const accountNames = books.accounts.map(({ name }) => name)
      const context = { now: new Date(), accountNames, people }
      const entries = readNote(text.trim(), context)
      return entries && (await toLines(books, entries, draft.takeIds(entries.length)))
    } finally {
      setIsReading(false)
    }
  }

  async function submit() {
    const { text, noteIds } = draft
    if (!text.trim() || busy) return
    if (holdsSecret(text)) return store.setState({ problem: messages.capture.secret })
    if (state.lines.length > 0 && text === state.source) return box.openReview()
    const wish = readWish(text)
    if (wish) {
      draft.write('')
      return navigate({ to: '/money/ask', search: wish })
    }
    box.begin()
    const lines = await readLines(text)
    if (!lines) {
      if (chat.send(text, noteIds)) draft.write('')
      return navigate({ to: '/chat' })
    }
    store.setState({ lines, source: text, noteIds })
    if (!(await box.settle())) box.openReview()
  }

  return {
    ...box,
    text: draft.text,
    write: (next: string) => {
      draft.write(next)
      store.setState({ problem: null })
    },
    submit,
    busy,
  }
}
