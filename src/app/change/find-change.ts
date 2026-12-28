import type { ChangeWish } from '@/features/capture/read-change'
import type { Proposal, RecordChange } from './change'
import { findChangeable } from './find-changeable'
import { propose } from './propose'
import { type Changeable, loadChangeable } from './records'

const MOST_CHOICES = 6

export function toChange(
  wish: ChangeWish,
  records: Changeable[],
  now: Date,
): RecordChange | string | null {
  const found = findChangeable(wish, records)
  if (found.length === 0) return null
  const proposals = found.map((record) => propose(wish, record, records, now))
  const choices = proposals.filter((each): each is Proposal => typeof each !== 'string')
  if (choices.length === 0)
    return proposals.find((each) => typeof each === 'string') ?? null
  return {
    id: crypto.randomUUID(),
    choices: choices.slice(0, MOST_CHOICES),
    done: null,
    isUndone: false,
    problem: null,
  }
}

export async function findChange(wish: ChangeWish, now: Date) {
  return toChange(wish, await loadChangeable(now), now)
}
