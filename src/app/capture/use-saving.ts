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
    step: (line: NoteLine) => Promise<string | null>,
    failure: string,
  ): Promise<SaveResult> {
    setBusy(true)
    const saved: NoteLine[] = []
    let problem: string | null = null
    try {
      for (const line of lines) {
        problem = await step(line)
        if (problem) break
        saved.push(line)
      }
    } catch (error) {
      problem = `${failure}. ${describeError(error)}`
    }
    refresh(saved)
    setBusy(false)
    return { saved, left: lines.slice(saved.length), problem }
  }

  async function saveOne(line: NoteLine): Promise<string | null> {
    const outcome = await saveLine(line, personId)
    return outcome === 'taken' ? messages.capture.menuTaken : null
  }

  async function undoOne(line: NoteLine): Promise<null> {
    await undoLine(line)
    return null
  }

  return {
    busy,
    save: (lines: NoteLine[]) => run(lines, saveOne, messages.errors.notSaved),
    undo: (lines: NoteLine[]) => run(lines, undoOne, messages.capture.notUndone),
  }
}
