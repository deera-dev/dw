import type { NoteLine } from '@/features/capture/note-line'

export const CATS = ['joji', 'jejen'] as const
export const MOODS = ['calm', 'happy', 'thinking', 'stern', 'hissing', 'playful'] as const

export type CatName = (typeof CATS)[number]
export type Mood = (typeof MOODS)[number]
export type Row = { label: string; value: string }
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
  problem: string | null
  hasFailed: boolean
}

export type Turn = MyTurn | CatTurn

export type CatReply = Pick<CatTurn, 'from' | 'mood' | 'say'> & Partial<CatTurn>

const ONLY_JOJI: Mood[] = ['stern', 'hissing']

function moodOf(cat: CatName, mood: Mood): Mood {
  const isBorrowed = cat === 'jejen' ? ONLY_JOJI.includes(mood) : mood === 'playful'
  return isBorrowed ? 'calm' : mood
}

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
    problem: null,
    hasFailed: false,
    ...reply,
    mood: moodOf(reply.from, reply.mood),
  }
}
