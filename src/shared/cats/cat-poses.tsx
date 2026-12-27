import { CatCollar } from './cat-collar'
import { CatHead } from './cat-head'
import type { DrawingProps } from './cat-look'

export function SleepingCat({ coat, mood }: DrawingProps) {
  return (
    <>
      <path
        className="cat-breathe"
        d="M26 204c-4-52 38-74 90-72s78 34 76 70c-1 22-16 30-38 30H58c-20 0-31-8-32-28z"
        fill={coat.fur}
      />
      <path d="M126 232c-8-36 20-54 42-42s22 42-14 42z" fill={coat.shade} />
      <path
        d="M178 216c-12 14-44 8-70 6"
        fill="none"
        stroke={coat.shade}
        strokeWidth="21"
        strokeLinecap="round"
      />
      <g transform="translate(2 124)">
        <CatHead coat={coat} mood={mood} onBody />
      </g>
    </>
  )
}

const ARM = 'M-10 190C20 190 38 182 62 172'
const FLIP = 'matrix(-1 0 0 1 200 0)'

function Arm() {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={ARM} stroke="#d2a07e" strokeWidth="22" />
      <path d="M-10 190C6 190 14 188 24 186" stroke="#4b5062" strokeWidth="32" />
    </g>
  )
}

export function CarriedCat({ coat, mood }: DrawingProps) {
  const frontLeg = 'M74 130C54 124 40 130 32 146'
  const hindLeg = 'M78 206v18'
  return (
    <g className="cat-dangle">
      <path
        d="M122 200c22 4 26 12 25 24"
        fill="none"
        stroke={coat.shade}
        strokeWidth="19"
        strokeLinecap="round"
      />
      <path
        d="M100 84c32 0 38 34 38 70s4 62-38 62s-38-26-38-62s6-70 38-70z"
        fill={coat.fur}
      />
      <path
        d="M100 96c20 0 24 30 24 60s0 50-24 50s-24-20-24-50s4-60 24-60z"
        fill={coat.chest}
      />
      {[undefined, FLIP].map((flip) => (
        <g key={flip ?? 'left'} transform={flip} fill="none" strokeLinecap="round">
          <path d={hindLeg} stroke={coat.shade} strokeWidth="26" />
          <path d={hindLeg} stroke={coat.legs} strokeWidth="22" />
          <Arm />
          <path d={frontLeg} stroke={coat.shade} strokeWidth="25" />
          <path d={frontLeg} stroke={coat.legs} strokeWidth="21" />
        </g>
      ))}
      {coat.collar ? <CatCollar kind={coat.collar} /> : null}
      <g transform="translate(40 8)">
        <CatHead coat={coat} mood={mood} onBody />
      </g>
    </g>
  )
}

export function PlayingCat({ coat, mood }: DrawingProps) {
  const tail = 'M166 150c22-18 24-46 8-66'
  const paw = 'M96 218H52'
  return (
    <>
      <path
        className="cat-tail"
        d={tail}
        fill="none"
        stroke={coat.shade}
        strokeWidth="21"
        strokeLinecap="round"
      />
      <path
        d="M70 218c0-40 34-86 84-84c30 2 38 30 34 58l-4 40h-28l-4-26q-20 18-46 20z"
        fill={coat.fur}
      />
      <path d="M152 232c-16-20-6-52 18-50c22 2 24 30 14 50z" fill={coat.shade} />
      <g fill="none" strokeLinecap="round">
        <path d={paw} stroke={coat.shade} strokeWidth="25" />
        <path d={paw} stroke={coat.legs} strokeWidth="21" />
      </g>
      <g transform="translate(12 104) rotate(6 60 60)">
        <CatHead coat={coat} mood={mood} onBody />
      </g>
      <circle className="cat-ball" cx="18" cy="221" r="11" fill={coat.eyes} />
    </>
  )
}
