export const SHARED_MOODS = ['calm', 'happy', 'thinking', 'asleep'] as const
export const JOJI_MOODS = [...SHARED_MOODS, 'stern', 'hissing', 'carried'] as const
export const JEJEN_MOODS = [...SHARED_MOODS, 'playful', 'curious'] as const

export type JojiMood = (typeof JOJI_MOODS)[number]
export type JejenMood = (typeof JEJEN_MOODS)[number]
export type Mood = JojiMood | JejenMood

export type Collar = 'flowers' | 'chain'

export type Coat = {
  fur: string
  shade: string
  muzzle: string
  feet: string
  marks: string
  skull: string
  ear: string
  hasHeavyLids: boolean
  isStocky: boolean
  collar: Collar | null
  chest: string
  legs: string
  inner: string
  nose: string
  tongue: string
  eyes: string
  dark: string
  shine: string
}

export type DrawingProps = { coat: Coat; mood: Mood }

export const MIRROR = 'matrix(-1 0 0 1 120 0)'
