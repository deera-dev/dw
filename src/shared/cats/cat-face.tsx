import type { ReactNode } from 'react'
import type { Coat, DrawingProps, Mood } from './cat-look'

const RIGHT_HALF = 'matrix(-1 0 0 1 120 0)'
const LID = { fill: 'none', strokeWidth: 4.5, strokeLinecap: 'round' } as const

const MOUTHS: Record<Exclude<Mood, 'happy'>, string> = {
  calm: 'M60 79v4q0 6-6.5 6q-4 0-5.5-3M60 83q0 6 6.5 6q4 0 5.5-3',
  stern: 'M60 79v5M52 89q8-5 16 0',
  thinking: 'M60 79v5M55 88q6-3 12 1',
  asleep: 'M60 79v3q0 5-5 5M60 82q0 5 5 5',
}

function Mouth({ coat, mood }: DrawingProps) {
  if (mood === 'happy') {
    return (
      <>
        <path d="M47 84q13 5 26 0q-1 15-13 15t-13-15z" fill={coat.dark} />
        <path d="M53 95q7-6 14 0q-3 4-7 4t-7-4z" fill={coat.nose} />
      </>
    )
  }
  return (
    <path
      d={MOUTHS[mood]}
      fill="none"
      stroke={coat.dark}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

function OpenEye({ coat, x, y }: { coat: Coat; x: number; y: number }) {
  return (
    <g className="cat-blink">
      <ellipse cx="39" cy="61" rx="10.5" ry="11.5" fill={coat.eyes} />
      <ellipse cx={39 + x} cy={61 + y} rx="6" ry="8" fill={coat.dark} />
      <circle cx={41 + x} cy={57.5 + y} r="2.4" fill={coat.light} />
    </g>
  )
}

function eyes({ coat, mood }: DrawingProps): [ReactNode, ReactNode] {
  if (mood === 'thinking') {
    return [
      <OpenEye key="left" coat={coat} x={3} y={-3} />,
      <OpenEye key="right" coat={coat} x={-3} y={-3} />,
    ]
  }
  const eye = {
    calm: <OpenEye coat={coat} x={0} y={0} />,
    happy: <path d="M29 65q10-14 20 0" stroke={coat.dark} {...LID} />,
    asleep: <path d="M29 62q10 9 20 0" stroke={coat.dark} {...LID} />,
    stern: (
      <>
        <path d="M28 57l22 4.5q0 11.5-11 11.5q-11.5 0-11-16z" fill={coat.eyes} />
        <ellipse cx="40.5" cy="65.5" rx="4" ry="6.5" fill={coat.dark} />
        <path d="M27 56l24 5" stroke={coat.dark} {...LID} />
      </>
    ),
  }[mood]
  return [eye, eye]
}

export function CatFace({ coat, mood }: DrawingProps) {
  const [left, right] = eyes({ coat, mood })
  return (
    <>
      <g fill={coat.light}>
        <ellipse cx="60" cy="91" rx="11" ry="8" />
        <ellipse cx="49.5" cy="83" rx="13.5" ry="10" />
        <ellipse cx="70.5" cy="83" rx="13.5" ry="10" />
      </g>
      <Mouth coat={coat} mood={mood} />
      <path d="M53.5 72q6.5-2.5 13 0q-1 6-6.5 8q-5.5-2-6.5-8z" fill={coat.nose} />
      {left}
      <g transform={RIGHT_HALF}>{right}</g>
    </>
  )
}
