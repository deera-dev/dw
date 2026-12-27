import { checkItems } from '@/features/capture/check-items'
import { type NoteEntry, needsCheck } from '@/features/capture/entry'
import type { MoneyPlan } from '@/features/finance/plan/plan'
import { messages } from '@/shared/messages'
import type { ChatAnswer } from './answer'
import { hasUnknownFigure } from './check-figures'
import { findMove } from './find-move'
import { type ChatQuestion, describeEarlier } from './prompt'
import type { CatReply } from './turn'

const MOST_ROWS = 8

const text = messages.chat

type Reading = { reply: CatReply; entries: NoteEntry[] }

export function replyToEntries(entries: NoteEntry[]): Reading {
  const isMoney = entries.some(({ kind }) => kind === 'money')
  return {
    reply: {
      from: isMoney ? 'joji' : 'jejen',
      mood: isMoney ? 'calm' : 'happy',
      say: [needsCheck(entries) ? text.checkFirst : text.kept],
    },
    entries,
  }
}

export async function replyToAnswer(
  { answer, read }: { answer: ChatAnswer; read: string[] },
  question: ChatQuestion,
  loadPlan: () => Promise<MoneyPlan | null>,
): Promise<Reading> {
  const { who, mood, items } = answer
  const entries = checkItems(question.text, items, question.now)
  const say = answer.say.map((words) => words.trim()).filter(Boolean)
  const rows = answer.rows.slice(0, MOST_ROWS)
  const said = [...say, ...rows.flatMap(({ label, value }) => [label, value])]
  const known = [...read, question.text, describeEarlier(question.earlier)]
  const isUnsure = said.length === 0 || hasUnknownFigure(said, known)
  if (isUnsure && entries.length > 0) return replyToEntries(entries)
  if (isUnsure) {
    const reply: CatReply = {
      from: who,
      mood: 'thinking',
      say: [text.unsureFigures],
      hasFailed: true,
    }
    return { reply, entries }
  }
  const reply: CatReply = { from: who, mood, say, rows }
  if (!answer.move) return { reply, entries }
  const move = findMove(answer.move, question.text, await loadPlan())
  return typeof move === 'string'
    ? { reply: { from: 'joji', mood: 'thinking', say: [move] }, entries }
    : { reply: { ...reply, from: 'joji', move }, entries }
}
