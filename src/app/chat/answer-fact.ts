import { type Fact, fetchFacts } from '@/features/facts/api'
import { describeFact } from '@/features/facts/fact'
import { toDateKey } from '@/shared/local-date'
import { resemblesText } from '@/shared/match-text'
import { messages } from '@/shared/messages'
import type { KnownQuestion } from './known-question'
import type { ToolContext } from './tools/tool'
import type { CatReply, Row } from './turn'

export async function answerFact(
  { words, isOpening }: Extract<KnownQuestion, { kind: 'fact' }>,
  { now }: ToolContext,
): Promise<CatReply | null> {
  const today = toDateKey(now)
  const isAsked = ({ title }: Fact) =>
    isOpening ? title.toLowerCase().startsWith(`${words} `) : resemblesText(title, words)
  const found = (await fetchFacts()).filter(isAsked)
  const jejen = (say: string, rows: Row[] = []): CatReply => ({
    from: 'jejen',
    mood: 'happy',
    say: [say],
    rows,
  })
  const [only, ...others] = found
  if (!only) return null
  if (others.length === 0) return jejen(`${describeFact(only, today) || only.title}.`)
  const rows = found.map((fact) => ({
    label: fact.title,
    value: describeFact(fact, today),
  }))
  return jejen(messages.chat.known.facts(found.length), rows)
}
