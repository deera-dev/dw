import { messages } from '../messages'
import { CatBody } from './cat-body'
import { CatHead } from './cat-head'
import type { Mood } from './cat-look'
import { type CatName, COATS } from './coats'

type CatProps = {
  who: CatName
  mood: Mood
  pose?: 'head' | 'sitting'
  isNamedNearby?: boolean
  className: string
}

export function Cat({
  who,
  mood,
  pose = 'head',
  isNamedNearby = false,
  className,
}: CatProps) {
  const isHead = pose === 'head'
  const Drawing = isHead ? CatHead : CatBody
  return (
    <svg
      viewBox={isHead ? '0 0 120 112' : '0 0 200 240'}
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={messages.cats.describe(who, mood)}
      aria-hidden={isNamedNearby || undefined}
    >
      <Drawing coat={COATS[who]} mood={mood} />
    </svg>
  )
}
