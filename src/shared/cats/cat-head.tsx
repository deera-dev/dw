import { CatFace } from './cat-face'
import { type Coat, type DrawingProps, MIRROR, type Mood } from './cat-look'

const EAR_TURN: Record<Mood, number> = {
  calm: 0,
  happy: 2,
  thinking: 0,
  asleep: -8,
  stern: -6,
  hissing: -26,
  carried: -12,
  playful: 4,
}
const EAR = 'M12 56C11 40 12 26 15 17c2-6 8-6 13-3l24 16z'
const INNER_EAR = 'M20 42c0-8 0-13 1.5-17c1-3 3-3 6-1l12 8z'
const SKULL = 'M60 23c27 0 46 14 50 36c5 30-19 49-50 49s-55-19-50-49c4-22 23-36 50-36z'
const BLAZE =
  'M60 34c2 16 7 24 17 31c13 7 20 15 16 25c-7 12-19 17-33 17s-26-5-33-17c-4-10 3-18 16-25c10-7 15-15 17-31z'
const WHISKERS = 'M29 82L5 78M29 88L6 93'

function turned(mood: Mood): string {
  return `rotate(${EAR_TURN[mood]} 40 40)`
}

function Ear({ coat, mood }: DrawingProps) {
  return (
    <g transform={turned(mood)}>
      <path d={EAR} fill={coat.fur} />
      <path d={INNER_EAR} fill={coat.inner} />
    </g>
  )
}

function HeadShadow({ coat, mood }: DrawingProps) {
  const ear = <path d={EAR} transform={turned(mood)} />
  return (
    <g fill={coat.shade} stroke={coat.shade} strokeWidth="7" strokeLinejoin="round">
      {ear}
      <g transform={MIRROR}>{ear}</g>
      <path d={SKULL} />
    </g>
  )
}

function Whiskers({ coat }: { coat: Coat }) {
  return (
    <g fill="none" stroke={coat.shine} strokeWidth="1.5" strokeLinecap="round">
      <path d={WHISKERS} opacity="0.7" />
      <path d={WHISKERS} opacity="0.7" transform={MIRROR} />
    </g>
  )
}

type CatHeadProps = DrawingProps & { onBody?: boolean }

export function CatHead({ coat, mood, onBody = false }: CatHeadProps) {
  const isAlert = mood === 'thinking' || mood === 'playful'
  return (
    <>
      {onBody ? <HeadShadow coat={coat} mood={mood} /> : null}
      <g className={isAlert ? 'cat-ear' : undefined}>
        <Ear coat={coat} mood={mood} />
      </g>
      <g transform={MIRROR}>
        <Ear coat={coat} mood={mood} />
      </g>
      <path d={SKULL} fill={coat.fur} />
      {coat.blaze ? <path d={BLAZE} fill={coat.blaze} /> : null}
      <CatFace coat={coat} mood={mood} />
      <Whiskers coat={coat} />
    </>
  )
}
