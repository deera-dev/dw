import { CatFace } from './cat-face'
import type { DrawingProps, Mood } from './cat-look'

const EAR_TURN: Record<Mood, number> = {
  calm: 0,
  happy: 3,
  stern: -15,
  thinking: 0,
  asleep: -9,
}
const EAR = 'M17 60L15 18q0-9 8-5l36 20z'
const WHISKERS = 'M31 80L7 75M31 86L8 90'

function Ear({ coat, mood }: DrawingProps) {
  return (
    <g transform={`rotate(${EAR_TURN[mood]} 36 46)`}>
      <path d={EAR} fill={coat.fur} />
      <path d="M24 47l-1-21q0-4 4-2l18 11z" fill={coat.inner} />
    </g>
  )
}

const SKULL = 'M60 26c27 0 45 15 47 39c2 26-19 40-47 40s-49-14-47-40c2-24 20-39 47-39z'

function HeadShadow({ coat, mood }: DrawingProps) {
  const ear = <path d={EAR} transform={`rotate(${EAR_TURN[mood]} 36 46)`} />
  return (
    <g fill={coat.shade} stroke={coat.shade} strokeWidth="7" strokeLinejoin="round">
      {ear}
      <g transform="matrix(-1 0 0 1 120 0)">{ear}</g>
      <path d={SKULL} />
    </g>
  )
}

type CatHeadProps = DrawingProps & { onBody?: boolean }

export function CatHead({ coat, mood, onBody = false }: CatHeadProps) {
  return (
    <>
      {onBody ? <HeadShadow coat={coat} mood={mood} /> : null}
      <g className={mood === 'thinking' ? 'cat-ear' : undefined}>
        <Ear coat={coat} mood={mood} />
      </g>
      <g transform="matrix(-1 0 0 1 120 0)">
        <Ear coat={coat} mood={mood} />
      </g>
      <path d={SKULL} fill={coat.fur} />
      <CatFace coat={coat} mood={mood} />
      <g
        fill="none"
        stroke={coat.light}
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.8"
      >
        <path d={WHISKERS} />
        <path d={WHISKERS} transform="matrix(-1 0 0 1 120 0)" />
      </g>
    </>
  )
}
