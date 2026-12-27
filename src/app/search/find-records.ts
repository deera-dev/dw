import { matchesText, resemblesText } from '@/shared/match-text'
import type { Group } from './use-records'

type Found = { groups: Group[]; isGuess: boolean }

function keep(groups: Group[], isWanted: (words: string) => boolean): Group[] {
  return groups
    .map(({ kind, results }) => ({
      kind,
      results: results.filter(({ words }) => isWanted(words)),
    }))
    .filter(({ results }) => results.length > 0)
}

export function findRecords(all: Group[], query: string): Found {
  if (!query.trim()) return { groups: [], isGuess: false }
  const exact = keep(all, (words) => matchesText(words, query))
  if (exact.length > 0) return { groups: exact, isGuess: false }
  return { groups: keep(all, (words) => resemblesText(words, query)), isGuess: true }
}
