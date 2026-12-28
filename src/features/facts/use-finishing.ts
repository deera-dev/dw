import { useState } from 'react'
import { toDateKey } from '@/shared/local-date'
import type { Fact } from './api'
import { afterDone, datesOf } from './fact'
import { useUpdateFact } from './use-facts'

export function useFinishing() {
  const [finished, setFinished] = useState<Record<string, Fact>>({})
  const update = useUpdateFact()

  async function finish(fact: Fact) {
    const patch = afterDone(fact, toDateKey(new Date()))
    await update.mutateAsync({ id: fact.id, patch })
    setFinished((all) => ({ ...all, [fact.id]: fact }))
  }

  async function undo({ id }: Fact) {
    const before = finished[id]
    if (!before) return
    await update.mutateAsync({ id, patch: datesOf(before) })
    setFinished(({ [id]: _undone, ...others }) => others)
  }

  return { finished, finish, undo, busy: update.isPending, hasFailed: update.isError }
}

export type Finishing = ReturnType<typeof useFinishing>
