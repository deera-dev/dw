import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import type { NoteEntry } from '@/features/capture/entry'
import { findMissing } from '@/features/capture/find-missing'
import { type ChangeWish, readChange } from '@/features/capture/read-change'
import { readNote } from '@/features/capture/read-note'
import { readWish } from '@/features/capture/read-wish'
import { fetchPlan } from '@/features/finance/plan/api'
import type { AiFailure } from '@/lib/ask-claude'
import { describeAiFailure } from '@/shared/describe-ai-failure'
import { holdsSecret } from '@/shared/holds-secret'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { usePeople } from '@/shared/use-people'
import { useNoteLines } from '../capture/use-note-lines'
import { useSaving } from '../capture/use-saving'
import { toChangeWish } from '../change/change-item'
import { useChanging } from '../change/use-changing'
import { answerKnown } from './answer-known'
import {
  addTurn,
  clearTurns,
  openChat,
  removeTurn,
  setWaiting,
  useChatStore,
} from './chat-store'
import { readKnownQuestion } from './known-question'
import type { ChatQuestion } from './prompt'
import { replyToAnswer, replyToEntries } from './reply-to-answer'
import { type MadeChange, replyToChanges } from './reply-to-changes'
import { runQuestion } from './run-question'
import { type CatReply, type MyTurn, toCatTurn, toMyTurn } from './turn'

const AWAY: AiFailure = { problem: 'unavailable' }

export function useChat() {
  const queryClient = useQueryClient()
  const personId = useUserId()
  const people = usePeople()
  const { loadBooks, toLines } = useNoteLines()
  const { save, markNotes } = useSaving()
  const { make } = useChanging()
  const { turns, isWaiting } = useChatStore()

  useEffect(() => openChat(personId), [personId])

  async function file(
    reply: CatReply,
    entries: NoteEntry[],
    { noteIds }: MyTurn,
  ): Promise<CatReply> {
    if (entries.length === 0) return reply
    const books = await loadBooks()
    const lines = await toLines(books, entries)
    const now = new Date()
    const clear = lines.filter((line) => findMissing(line, now).length === 0)
    const { saved, problem } = await save(clear)
    const left = lines.filter(({ id }) => !saved.some((line) => line.id === id))
    if (left.length === 0) markNotes(noteIds, true)
    const isKept = reply.say[0] === messages.chat.kept
    const say = isKept && left.length > 0 ? [messages.chat.askFirst] : reply.say
    return { ...reply, say, lines: left, saved, problem, noteIds }
  }

  async function makeAll(wishes: ChangeWish[], now: Date): Promise<MadeChange[]> {
    const made: MadeChange[] = []
    for (const wish of wishes) made.push({ wish, result: await make(wish, now) })
    return made
  }

  async function answerChange(wish: ChangeWish, turn: MyTurn, now: Date) {
    const made = await makeAll([wish], now)
    if (made.some(({ result }) => result !== null)) return replyToChanges(made)
    const { meal, onDay: date, toTitle: menu } = wish
    if (!meal || !date || !menu) return null
    const { reply, entries } = replyToEntries([{ kind: 'meal', meal, menu, date }])
    return file(reply, entries, turn)
  }

  async function answer(turn: MyTurn): Promise<CatReply> {
    const { text } = turn
    const now = new Date()
    const wish = readWish(text)
    if (wish) return { from: 'joji', mood: 'thinking', say: [], wishes: [wish] }
    const change = readChange(text, toDateKey(now))
    const changed = change && (await answerChange(change, turn, now))
    if (changed) return changed
    const accountNames = (await loadBooks()).accounts.map(({ name }) => name)
    const clear = readNote(text, { now, accountNames, people })
    if (clear) {
      const { reply, entries } = replyToEntries(clear)
      return file(reply, entries, turn)
    }
    const context = { now, personId, people, queryClient }
    const known = readKnownQuestion(text)
    const looked = known && (await answerKnown(known, context).catch(() => null))
    if (looked) return looked
    const { turns: all } = useChatStore.getState()
    const question: ChatQuestion = {
      text,
      now,
      people,
      earlier: all.slice(
        0,
        all.findIndex(({ id }) => id === turn.id),
      ),
    }
    const outcome = await runQuestion(question, context)
    if ('problem' in outcome) return describeAway(outcome)
    if ('wishes' in outcome) {
      return { from: 'joji', mood: 'thinking', say: [], wishes: outcome.wishes }
    }
    const { reply, entries } = await replyToAnswer(outcome, question, () =>
      fetchPlan(undefined),
    )
    const wishes = outcome.answer.changes.flatMap((item) => toChangeWish(item, now) ?? [])
    if (wishes.length === 0) return file(reply, entries, turn)
    return file(replyToChanges(await makeAll(wishes, now)), entries, turn)
  }

  function describeAway(failure: AiFailure): CatReply {
    return {
      from: 'jejen',
      mood: 'thinking',
      say: [describeAiFailure(failure)],
      hasFailed: true,
    }
  }

  async function ask(turn: MyTurn) {
    setWaiting(true)
    const reply = await answer(turn).catch(() => describeAway(AWAY))
    addTurn(personId, toCatTurn(reply))
    setWaiting(false)
  }

  function send(written: string, noteIds: string[] = []): boolean {
    const text = written.trim()
    if (!text || useChatStore.getState().isWaiting) return false
    if (holdsSecret(text)) {
      const say = [messages.capture.secret]
      addTurn(personId, toCatTurn({ from: 'jejen', mood: 'thinking', say }))
      return true
    }
    const turn = toMyTurn(text, noteIds)
    addTurn(personId, turn)
    ask(turn)
    return true
  }

  function questionBefore(id: string): MyTurn | undefined {
    const index = turns.findIndex((turn) => turn.id === id)
    return turns.slice(0, index).findLast((turn) => turn.from === 'me')
  }

  function retry(id: string) {
    const turn = questionBefore(id)
    if (!turn || isWaiting) return
    removeTurn(personId, id)
    ask(turn)
  }

  async function keepAsNote(id: string) {
    const turn = questionBefore(id)
    if (!turn || isWaiting) return
    setWaiting(true)
    const { reply, entries } = replyToEntries([{ kind: 'note', body: turn.text }])
    const kept = toCatTurn(await file(reply, entries, turn))
    removeTurn(personId, id)
    addTurn(personId, kept)
    setWaiting(false)
  }

  return {
    turns,
    isWaiting,
    send,
    ask,
    retry,
    keepAsNote,
    clear: () => clearTurns(personId),
  }
}
