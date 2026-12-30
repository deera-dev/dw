import { messages } from '@/shared/messages'
import type { Fact } from './api'
import type { Finishing } from './use-finishing'

const text = messages.facts

export function FinishButton({ fact, finishing }: { fact: Fact; finishing: Finishing }) {
  const isFinished = fact.id in finishing.finished
  const press = isFinished ? finishing.undo : finishing.finish
  return (
    <button
      type="button"
      className="pill shrink-0"
      disabled={finishing.busy}
      aria-label={isFinished ? text.undoOf(fact.title) : text.doneOf(fact.title)}
      onClick={() => press(fact).catch(() => null)}
    >
      {isFinished ? messages.capture.undo : text.done}
    </button>
  )
}
