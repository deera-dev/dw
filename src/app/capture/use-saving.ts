import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { saveLine, undoLine } from '@/features/capture/api'
import { type NoteLine, TABLE_OF_KIND } from '@/features/capture/note-line'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { KEYS_BY_TABLE } from '../use-realtime-sync'

export type SaveResult = { saved: NoteLine[]; left: NoteLine[]; problem: string | null }

export function useSaving() {
  const queryClient = useQueryClient()
  const personId = useUserId()
  const [busy, setBusy] = useState(false)

  function refresh(lines: NoteLine[]) {
    const tables = new Set(lines.map(({ entry }) => TABLE_OF_KIND[entry.kind]))
    for (const table of tables) {
      for (const queryKey of KEYS_BY_TABLE[table] ?? []) {
        queryClient.invalidateQueries({ queryKey })
      }
    }
  }

  async function run(
    lines: NoteLine[],
    step: (line: NoteLine) => Promise<unknown>,
    failure: string,
  ): Promise<SaveResult> {
    setBusy(true)
    const saved: NoteLine[] = []
    let problem: string | null = null
    try {
      for (const line of lines) {
        await step(line)
        saved.push(line)
      }
    } catch (error) {
      problem = `${failure}. ${describeError(error)}`
    }
    refresh(saved)
    setBusy(false)
    return { saved, left: lines.slice(saved.length), problem }
  }

  return {
    busy,
    save: (lines: NoteLine[]) =>
      run(lines, (line) => saveLine(line, personId), messages.errors.notSaved),
    undo: (lines: NoteLine[]) => run(lines, undoLine, messages.capture.notUndone),
  }
}
