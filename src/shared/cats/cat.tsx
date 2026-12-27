import { messages } from '../messages'
import { CatHead } from './cat-head'
import type { JejenMood, JojiMood, Mood } from './cat-look'
import { CarriedCat, PlayingCat, SleepingCat } from './cat-poses'
import { SittingCat } from './cat-sitting'
import { COATS } from './coats'

type CatProps = {
  pose?: 'head' | 'whole'
  isNamedNearby?: boolean
  className: string
} & ({ who: 'joji'; mood: JojiMood } | { who: 'jejen'; mood: JejenMood })

const HEAD_TILT = 'rotate(13 60 62) translate(7 7) scale(0.88)'
const POSES: Partial<Record<Mood, typeof SittingCat>> = {
  asleep: SleepingCat,
  carried: CarriedCat,
  playful: PlayingCat,
}

export function Cat({
  who,
  mood,
  pose = 'head',
  isNamedNearby = false,
  className,
}: CatProps) {
  const isHead = pose === 'head'
  const Drawing = isHead ? CatHead : (POSES[mood] ?? SittingCat)
  return (
    <svg
      viewBox={isHead ? '0 0 120 112' : '0 0 200 240'}
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={messages.cats.describe(who, mood)}
      aria-hidden={isNamedNearby || undefined}
    >
      <g transform={isHead && mood === 'curious' ? HEAD_TILT : undefined}>
        <Drawing coat={COATS[who]} mood={mood} />
      </g>
    </svg>
  )
}
