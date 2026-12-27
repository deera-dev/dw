import { CatEye } from './cat-eye'
import { type DrawingProps, MIRROR, type Mood } from './cat-look'

type OpenMood = 'happy' | 'playful' | 'hissing'

const WHISKER_DOTS = 'M39 80h.01M45 79h.01M41 85h.01M47 84h.01M43 90h.01M49 89h.01'

const MOUTHS: Record<Exclude<Mood, OpenMood>, string> = {
  calm: 'M60 80v3q0 6-7 6q-4 0-6-3M60 83q0 6 7 6q4 0 6-3',
  stern: 'M60 80v4M51 90q9-6 18 0',
  thinking: 'M60 80v4M55 88q6-3 12 1',
  asleep: 'M60 80v2q0 5-5 5M60 82q0 5 5 5',
  carried: 'M60 80v5M53 88h14',
  curious: 'M60 80v3q0 4-5 4M60 83q0 4 5 4',
}

function OpenMouth({ coat, mood }: DrawingProps) {
  if (mood === 'hissing') {
    return (
      <>
        <path
          d="M60 79c12 0 19 5 18 13s-8 13-18 13s-17-5-18-13s6-13 18-13z"
          fill={coat.dark}
        />
        <path d="M49 100q11-11 22 0q-4 4-11 4t-11-4z" fill={coat.tongue} />
        <path d="M47 83l6 0l-2 8zM67 83h6l-4 8z" fill={coat.shine} />
      </>
    )
  }
  return (
    <>
      <path d="M46 84q14 6 28 0q-1 16-14 16t-14-16z" fill={coat.dark} />
      <path d="M52 96q8-7 16 0q-3 4-8 4t-8-4z" fill={coat.tongue} />
    </>
  )
}

function Mouth({ coat, mood }: DrawingProps) {
  if (mood === 'happy' || mood === 'playful' || mood === 'hissing') {
    return <OpenMouth coat={coat} mood={mood} />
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

export function CatFace({ coat, mood }: DrawingProps) {
  return (
    <>
      <g fill={coat.muzzle}>
        <ellipse cx="60" cy="93" rx="13" ry="9" />
        <ellipse cx="47.5" cy="84" rx="16" ry="11.5" />
        <ellipse cx="72.5" cy="84" rx="16" ry="11.5" />
      </g>
      {coat.hasHeavyLids ? null : (
        <g fill="none" stroke={coat.marks} strokeWidth="2.6" strokeLinecap="round">
          <path d={WHISKER_DOTS} />
          <path d={WHISKER_DOTS} transform={MIRROR} />
        </g>
      )}
      <Mouth coat={coat} mood={mood} />
      <path d="M52.5 73q7.5-3 15 0q-1 6-7.5 8q-6.5-2-7.5-8z" fill={coat.nose} />
      <CatEye coat={coat} mood={mood} glance={3} />
      <g transform={MIRROR}>
        <CatEye coat={coat} mood={mood} glance={-3} />
      </g>
    </>
  )
}
