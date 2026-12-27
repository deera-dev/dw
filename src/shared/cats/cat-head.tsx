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
  playful: 1,
  curious: 2,
}
const INNER_EAR = 'M19 43c-1-9-1-14 0-18c1-3 3-3 6-1l14 9z'
const BLAZE =
  'M60 45c2 11 5 17 10 21c15 2 26 9 28 18c-4 15-19 25-38 25s-34-10-38-25c2-9 13-16 28-18c5-4 8-10 10-21z'
const FOREHEAD_LINES = 'M47 31l2 10M55.5 29l1 12M64.5 29l-1 12M73 31l-2 10'
const WHISKERS = 'M31 82C22 78 13 77 3 78M31 88C22 88 13 91 6 96'
const BROW_WHISKERS = 'M37 45C35 36 31 29 24 23M42 44C41 36 39 30 35 25'

function turned(mood: Mood): string {
  return `rotate(${EAR_TURN[mood]} 40 40)`
}

function Ear({ coat, mood }: DrawingProps) {
  return (
    <g transform={turned(mood)}>
      <path d={coat.ear} fill={coat.fur} />
      <path d={INNER_EAR} fill={coat.inner} />
    </g>
  )
}

function HeadShadow({ coat, mood }: DrawingProps) {
  const ear = <path d={coat.ear} transform={turned(mood)} />
  return (
    <g fill={coat.shade} stroke={coat.shade} strokeWidth="7" strokeLinejoin="round">
      {ear}
      <g transform={MIRROR}>{ear}</g>
      <path d={coat.skull} />
    </g>
  )
}

function Whiskers({ coat }: { coat: Coat }) {
  const lines = coat.hasHeavyLids ? WHISKERS + BROW_WHISKERS : WHISKERS
  return (
    <g fill="none" stroke={coat.shine} strokeWidth="1.3" strokeLinecap="round">
      <path d={lines} opacity="0.75" />
      <path d={lines} opacity="0.75" transform={MIRROR} />
    </g>
  )
}

type CatHeadProps = DrawingProps & { onBody?: boolean }

export function CatHead({ coat, mood, onBody = false }: CatHeadProps) {
  const isAlert = ['thinking', 'playful', 'curious'].includes(mood)
  return (
    <>
      {onBody ? <HeadShadow coat={coat} mood={mood} /> : null}
      <g className={isAlert ? 'cat-ear' : undefined}>
        <Ear coat={coat} mood={mood} />
      </g>
      <g transform={MIRROR}>
        <Ear coat={coat} mood={mood} />
      </g>
      <path d={coat.skull} fill={coat.fur} />
      {coat.hasHeavyLids ? (
        <path d={BLAZE} fill={coat.marks} />
      ) : (
        <path
          d={FOREHEAD_LINES}
          fill="none"
          stroke={coat.marks}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
      <CatFace coat={coat} mood={mood} />
      <Whiskers coat={coat} />
    </>
  )
}
