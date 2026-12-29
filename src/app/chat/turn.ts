import type { NoteLine } from '@/features/capture/note-line'
import type { Direction } from '@/features/finance/signed-amount'
import { type CatName, moodFor } from '@/shared/cats/moods'
import type { RecordChange } from '../change/change'

export const CATS = ['joji', 'jejen'] as const
export const MOODS = ['calm', 'happy', 'thinking', 'stern', 'hissing', 'playful'] as const

export type Mood = (typeof MOODS)[number]
export type Row = {
  label: string
  value: string
  flow?: { direction: Direction; amount: number }
}
export type PurchaseWish = { name: string; price: number }

export type PocketMove = {
  month: string
  from: { id: string | null; name: string; left: number }
  to: { id: string; name: string; left: number }
  amount: number
}

export type MyTurn = {
  id: string
  at: string
  from: 'me'
  text: string
  noteIds: string[]
}

export type CatTurn = {
  id: string
  at: string
  from: CatName
  mood: Mood
  say: string[]
  rows: Row[]
  lines: NoteLine[]
  saved: NoteLine[]
  isDropped: boolean
  noteIds: string[]
  wishes: PurchaseWish[]
  move: PocketMove | null
  isMoved: boolean
  changes?: RecordChange[]
  showsFeatures: boolean
  problem: string | null
  hasFailed: boolean
}

export type Turn = MyTurn | CatTurn

export type CatReply = Pick<CatTurn, 'from' | 'mood' | 'say'> & Partial<CatTurn>

export function toMyTurn(text: string, noteIds: string[]): MyTurn {
  return {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    from: 'me',
    text,
    noteIds,
  }
}

export function toCatTurn(reply: CatReply): CatTurn {
  return {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    rows: [],
    lines: [],
    saved: [],
    isDropped: false,
    noteIds: [],
    wishes: [],
    move: null,
    isMoved: false,
    showsFeatures: false,
    problem: null,
    hasFailed: false,
    ...reply,
    mood: moodFor(reply.from, reply.mood),
  }
}
