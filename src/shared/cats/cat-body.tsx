import { CatHead } from './cat-head'
import type { DrawingProps } from './cat-look'

function Paw({ coat, x }: Pick<DrawingProps, 'coat'> & { x: number }) {
  return (
    <>
      <ellipse cx={x} cy="224" rx="15" ry="9" fill={coat.light} />
      <path
        d={`M${x - 4} 224v6M${x + 4} 224v6`}
        stroke={coat.shade}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  )
}

function SleepingCat({ coat, mood }: DrawingProps) {
  return (
    <>
      <path
        className="cat-breathe"
        d="M30 206c-4-48 36-70 86-68s74 32 72 66c-1 22-16 28-36 28H60c-20 0-29-8-30-26z"
        fill={coat.fur}
      />
      <path d="M124 232c-6-34 20-50 40-40s24 40-12 40z" fill={coat.shade} />
      <path
        d="M180 214c-10 18-44 12-74 10"
        fill="none"
        stroke={coat.fur}
        strokeWidth="19"
        strokeLinecap="round"
      />
      <g transform="translate(4 126)">
        <CatHead coat={coat} mood={mood} onBody />
      </g>
    </>
  )
}

export function CatBody({ coat, mood }: DrawingProps) {
  if (mood === 'asleep') return <SleepingCat coat={coat} mood={mood} />
  const isThinking = mood === 'thinking'
  return (
    <>
      <path
        className="cat-tail"
        d="M140 216c46 6 50-30 34-48c-10-12-6-26 6-28"
        fill="none"
        stroke={coat.shade}
        strokeWidth="19"
        strokeLinecap="round"
      />
      <path
        d="M100 88c32 0 44 40 50 78c6 40-2 66-50 66s-56-26-50-66c6-38 18-78 50-78z"
        fill={coat.fur}
      />
      <path d="M58 231c-18-8-14-52 10-52c18 0 22 52-2 52z" fill={coat.shade} />
      <path d="M142 231c18-8 14-52-10-52c-18 0-22 52 2 52z" fill={coat.shade} />
      <path d="M72 150h27v74H72z" fill={coat.fur} />
      <Paw coat={coat} x={84} />
      {isThinking ? null : (
        <>
          <path d="M101 150h27v74h-27z" fill={coat.fur} />
          <Paw coat={coat} x={116} />
        </>
      )}
      <path
        d="M100 100c22 0 25 24 21 44q-6 24-21 34q-15-10-21-34c-4-20-1-44 21-44z"
        fill={coat.light}
      />
      <g transform={isThinking ? 'translate(40 6) rotate(-7 60 100)' : 'translate(40 6)'}>
        <CatHead coat={coat} mood={mood} onBody />
      </g>
      {isThinking ? (
        <>
          <g fill="none" strokeLinecap="round">
            <path d="M124 176q14-28-5-54" stroke={coat.shade} strokeWidth="27" />
            <path d="M124 176q14-28-5-54" stroke={coat.fur} strokeWidth="21" />
          </g>
          <ellipse cx="116" cy="115" rx="13" ry="11" fill={coat.light} />
        </>
      ) : null}
    </>
  )
}
