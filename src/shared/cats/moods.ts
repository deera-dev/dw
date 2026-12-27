const EVERY_CAT = ['calm', 'happy', 'thinking', 'asleep'] as const

export const CAT_MOODS = {
  joji: [...EVERY_CAT, 'stern', 'hissing'],
  jejen: [...EVERY_CAT, 'playful', 'curious'],
} as const

export type CatName = keyof typeof CAT_MOODS
export type CatMood = (typeof CAT_MOODS)[CatName][number]

export function moodFor<Mood extends CatMood>(cat: CatName, mood: Mood): Mood | 'calm' {
  const own: readonly CatMood[] = CAT_MOODS[cat]
  return own.includes(mood) ? mood : 'calm'
}
