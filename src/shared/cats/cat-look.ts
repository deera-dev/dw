export const MOODS = ['calm', 'happy', 'stern', 'thinking', 'asleep'] as const

export type Mood = (typeof MOODS)[number]

export type Coat = {
  fur: string
  shade: string
  light: string
  inner: string
  nose: string
  eyes: string
  dark: string
}

export type DrawingProps = { coat: Coat; mood: Mood }
