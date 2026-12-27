import { useLocation } from '@tanstack/react-router'
import { useEffect } from 'react'
import { z } from 'zod'
import { create } from 'zustand'
import { useUserId } from '@/shared/session/session-store'
import { FEATURES, type FeatureId } from './catalog'

export type Shown = { id: string; day: string }
type Seen = { known: string[]; shown: Shown | null }

const NOTHING: Seen = { known: [], shown: null }

const seenShape = z.object({
  known: z.array(z.string()),
  shown: z.object({ id: z.string(), day: z.string() }).nullable(),
})

const keyOf = (personId: string) => `dw-features-1-${personId}`

const useSeenStore = create<Record<string, Seen>>(() => ({}))

function read(personId: string): Seen {
  const current = useSeenStore.getState()[personId]
  if (current) return current
  try {
    const kept = JSON.parse(localStorage.getItem(keyOf(personId)) ?? 'null')
    return seenShape.safeParse(kept).data ?? NOTHING
  } catch {
    return NOTHING
  }
}

function keep(personId: string, seen: Seen) {
  useSeenStore.setState({ [personId]: seen })
  try {
    localStorage.setItem(keyOf(personId), JSON.stringify(seen))
  } catch {
    return
  }
}

export function markKnown(personId: string, id: FeatureId) {
  const seen = read(personId)
  if (!seen.known.includes(id)) {
    keep(personId, { ...seen, known: [...seen.known, id] })
  }
}

export function markShown(personId: string, shown: Shown) {
  keep(personId, { ...read(personId), shown })
}

export function useSeen(personId: string): Seen {
  return useSeenStore((state) => state[personId]) ?? read(personId)
}

export function useRememberOpened() {
  const personId = useUserId()
  const path = useLocation({ select: ({ pathname }) => pathname.replace(/(.)\/$/, '$1') })
  useEffect(() => {
    const opened = FEATURES.find(({ to }) => to === path)
    if (personId && opened) markKnown(personId, opened.id)
  }, [personId, path])
}
