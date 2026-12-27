import { CatCollar } from './cat-collar'
import { CatHead } from './cat-head'
import type { Coat, DrawingProps, Mood } from './cat-look'

const TAIL = 'M142 214c46 6 52-28 36-46c-9-11-6-24 4-28'
const PUFFED_TAIL =
  'M140 220L149 225L157 221L167 223L173 215L183 212L184 202L192 196L189 185L195 177L189 167L192 157L185 147L185 137L178 127L170 116L166 129L162 140L165 150L160 159L164 167L157 174L161 180L154 183L158 189L152 189L155 195L151 194L150 200L146 199L140 204z'
const LEG_PATCH = 'M69 170c9-5 15 6 12 19c-3 9-12 8-12 0z'
const HEAD_TURN: Partial<Record<Mood, number>> = { thinking: -7, curious: 13 }
const RAISED_LEG = 'M126 178q12-26-6-52'

function Leg({ coat, x }: { coat: Coat; x: number }) {
  return (
    <>
      <path d={`M${x - 15} 150h30v64q3 18-15 18t-15-18z`} fill={coat.legs} />
      <path
        d={`M${x - 15} 188v26q-3 18 15 18t15-18v-26M${x - 5} 223v7M${x + 5} 223v7`}
        fill="none"
        stroke={coat.shade}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </>
  )
}

function Tail({ coat, mood }: DrawingProps) {
  if (mood === 'hissing') {
    return (
      <path
        d={PUFFED_TAIL}
        fill={coat.shade}
        stroke={coat.shade}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    )
  }
  return (
    <path
      className="cat-tail"
      d={TAIL}
      fill="none"
      stroke={coat.shade}
      strokeWidth="23"
      strokeLinecap="round"
    />
  )
}

export function SittingCat({ coat, mood }: DrawingProps) {
  const isThinking = mood === 'thinking'
  return (
    <>
      <Tail coat={coat} mood={mood} />
      <g transform={coat.isStocky ? 'matrix(1.16 0 0 1 -16 0)' : undefined}>
        <path
          d="M100 90c36 0 50 36 56 74c7 44-6 68-56 68s-63-24-56-68c6-38 20-74 56-74z"
          fill={coat.fur}
        />
        <path d="M58 232c-22-10-16-56 12-56c18 0 20 56-2 56z" fill={coat.shade} />
        <path d="M142 232c22-10 16-56-12-56c-18 0-20 56 2 56z" fill={coat.shade} />
      </g>
      <g fill={coat.feet}>
        <ellipse cx="58" cy="226" rx="13" ry="7" />
        <ellipse cx="142" cy="226" rx="13" ry="7" />
      </g>
      <Leg coat={coat} x={84} />
      {isThinking ? null : <Leg coat={coat} x={116} />}
      <path
        d="M100 100c30 0 36 24 32 46q-6 26-32 34q-26-8-32-34c-4-22 2-46 32-46z"
        fill={coat.chest}
      />
      {coat.hasHeavyLids ? <path d={LEG_PATCH} fill={coat.fur} /> : null}
      {coat.collar ? <CatCollar kind={coat.collar} /> : null}
      <g transform={`translate(40 8) rotate(${HEAD_TURN[mood] ?? 0} 60 100)`}>
        <CatHead coat={coat} mood={mood} onBody />
      </g>
      {isThinking ? (
        <g fill="none" strokeLinecap="round">
          <path d={RAISED_LEG} stroke={coat.shade} strokeWidth="30" />
          <path d={RAISED_LEG} stroke={coat.legs} strokeWidth="25" />
        </g>
      ) : null}
    </>
  )
}
