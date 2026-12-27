import { z } from 'zod'
import { create } from 'zustand'
import type { CatTurn, Turn } from './turn'

const DAY_MS = 24 * 60 * 60 * 1000

type ChatState = { personId: string; turns: Turn[]; isWaiting: boolean }

const isTurn = (value: unknown): value is Turn =>
  z.object({ id: z.string(), at: z.iso.datetime(), from: z.string() }).safeParse(value)
    .success

const keyOf = (personId: string) => `dw-chat-1-${personId}`

function isFresh({ at }: Turn): boolean {
  return Date.now() - Date.parse(at) < DAY_MS
}

function readTurns(personId: string): Turn[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(keyOf(personId)) ?? '[]')
    return Array.isArray(kept) ? kept.filter(isTurn).filter(isFresh) : []
  } catch {
    return []
  }
}

function keepTurns(personId: string, turns: Turn[]) {
  try {
    if (turns.length > 0) localStorage.setItem(keyOf(personId), JSON.stringify(turns))
    else localStorage.removeItem(keyOf(personId))
  } catch {
    return
  }
}

export const useChatStore = create<ChatState>(() => ({
  personId: '',
  turns: [],
  isWaiting: false,
}))

export function openChat(personId: string) {
  const state = useChatStore.getState()
  const isSame = state.personId === personId
  const turns = isSame ? state.turns.filter(isFresh) : readTurns(personId)
  if (isSame && turns.length === state.turns.length) return
  keepTurns(personId, turns)
  useChatStore.setState({ personId, turns, isWaiting: isSame && state.isWaiting })
}

function setTurns(personId: string, change: (turns: Turn[]) => Turn[]) {
  openChat(personId)
  const turns = change(useChatStore.getState().turns)
  keepTurns(personId, turns)
  useChatStore.setState({ turns })
}

export const addTurn = (personId: string, turn: Turn) =>
  setTurns(personId, (turns) => [...turns, turn])

export const changeTurn = (personId: string, id: string, patch: Partial<CatTurn>) =>
  setTurns(personId, (turns) =>
    turns.map((turn) =>
      turn.id === id && turn.from !== 'me' ? { ...turn, ...patch } : turn,
    ),
  )

export const removeTurn = (personId: string, id: string) =>
  setTurns(personId, (turns) => turns.filter((turn) => turn.id !== id))

export const clearTurns = (personId: string) => setTurns(personId, () => [])

export const setWaiting = (isWaiting: boolean) => useChatStore.setState({ isWaiting })
