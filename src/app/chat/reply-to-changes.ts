import type { ChangeWish } from '@/features/capture/read-change'
import { messages } from '@/shared/messages'
import type { RecordChange } from '../change/change'
import type { CatReply } from './turn'

const text = messages.chat.changes

export type MadeChange = { wish: ChangeWish; result: RecordChange | string | null }

export function replyToChanges(made: MadeChange[]): CatReply {
  const changes = made.flatMap(({ result }) =>
    result !== null && typeof result === 'object' ? result : [],
  )
  const problems = made.flatMap(({ wish, result }) => {
    if (result === null) return text.notFound(wish.what)
    return typeof result === 'string' ? result : []
  })
  const isAsking = changes.some(({ done, problem }) => !done && !problem)
  const hasFailed = changes.some(({ problem }) => problem)
  const isDone = changes.length > 0 && !isAsking && !hasFailed
  const lead = isAsking ? text.which : hasFailed ? text.failed : text.done
  return {
    from: 'jejen',
    mood: isDone ? 'happy' : 'thinking',
    say: [...(changes.length > 0 ? [lead] : []), ...problems],
    changes,
  }
}
