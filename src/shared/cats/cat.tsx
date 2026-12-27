import { type CatMood, type CatName, moodFor } from './moods'

const SIZES = {
  joji: { head: [700, 670], whole: [1210, 1080] },
  jejen: { head: [690, 630], whole: [1160, 1620] },
} as const

type CatProps = {
  who: CatName
  mood: CatMood
  pose: keyof (typeof SIZES)[CatName]
  alt: string
  className: string
}

export function Cat({ who, mood, pose, alt, className }: CatProps) {
  const [width, height] = SIZES[who][pose]
  const drawing = `${who}-${moodFor(who, mood)}`
  return (
    <img
      src={`/cats/${pose === 'head' ? `${drawing}-head` : drawing}.svg`}
      alt={alt}
      width={width}
      height={height}
      className={`shrink-0 object-contain ${className}`}
    />
  )
}
