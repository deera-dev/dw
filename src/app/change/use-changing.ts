import { useQueryClient } from '@tanstack/react-query'
import type { ChangeWish } from '@/features/capture/read-change'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { KEYS_BY_TABLE } from '../use-realtime-sync'
import type { Proposal, RecordChange } from './change'
import { findChange } from './find-change'
import { applyChange, undoChange } from './write-change'

type Patch = Partial<RecordChange>

export function useChanging() {
  const queryClient = useQueryClient()
  const personId = useUserId()

  async function run(proposal: Proposal, isBack: boolean): Promise<Patch> {
    const write = isBack ? undoChange : applyChange
    try {
      await write(proposal, personId)
    } catch (error) {
      const failure = isBack ? messages.capture.notUndone : messages.errors.notSaved
      return { problem: `${failure}. ${describeError(error)}` }
    }
    for (const { table } of proposal.rows) {
      for (const queryKey of KEYS_BY_TABLE[table] ?? []) {
        queryClient.invalidateQueries({ queryKey })
      }
    }
    return { done: proposal, isUndone: isBack, problem: null }
  }

  async function make(wish: ChangeWish, now: Date) {
    const change = await findChange(wish, now, personId)
    if (change === null || typeof change === 'string') return change
    const [only, ...others] = change.choices
    if (!only || others.length > 0) return change
    return { ...change, ...(await run(only, false)) }
  }

  return { make, run }
}
