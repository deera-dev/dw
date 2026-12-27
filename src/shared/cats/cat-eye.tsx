import type { Coat, DrawingProps } from './cat-look'

const LINE = {
  fill: 'none',
  strokeWidth: 4.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

type OpenEyeProps = { coat: Coat; x?: number; y?: number; pupil?: number }

function OpenEye({ coat, x = 0, y: height = 0, pupil = 7 }: OpenEyeProps) {
  const y = coat.hasHeavyLids ? Math.max(height, 2) : height
  return (
    <>
      <g className="cat-blink">
        <circle cx="35" cy="62" r="12.5" fill={coat.eyes} />
        <ellipse cx={35 + x} cy={62 + y} rx={pupil} ry={pupil + 1.5} fill={coat.dark} />
        <circle cx={37.5 + x} cy={58 + y} r="2.8" fill={coat.shine} />
      </g>
      {coat.hasHeavyLids ? (
        <>
          <path d="M19 44h32l-2 14l-29-3z" fill={coat.fur} />
          <path d="M22 55l26 3.5" stroke={coat.dark} {...LINE} strokeWidth="3.6" />
        </>
      ) : null}
    </>
  )
}

export function CatEye({ coat, mood, glance }: DrawingProps & { glance: number }) {
  if (mood === 'thinking') return <OpenEye coat={coat} x={glance} y={-3.5} pupil={6} />
  if (mood === 'curious') return <OpenEye coat={coat} y={-2} pupil={8.5} />
  if (mood === 'playful') return <OpenEye coat={coat} pupil={9.5} />
  if (mood === 'happy') return <path d="M24 66q11-15 22 0" stroke={coat.dark} {...LINE} />
  if (mood === 'asleep') return <path d="M24 63q11 9 22 0" stroke={coat.dark} {...LINE} />
  if (mood === 'hissing') {
    return <path d="M25 53l19 10l-19 8" stroke={coat.dark} {...LINE} />
  }
  if (mood === 'carried') {
    return (
      <>
        <path d="M22.5 62h25q-1 12-12.5 12t-12.5-12z" fill={coat.eyes} />
        <path d="M29 62h12q0 9-6 9t-6-9z" fill={coat.dark} />
        <path d="M22 62h26" stroke={coat.dark} {...LINE} />
      </>
    )
  }
  if (mood === 'stern') {
    return (
      <>
        <circle cx="35" cy="63" r="14" fill={coat.eyes} />
        <circle cx="36" cy="63" r="4.5" fill={coat.dark} />
        <path d="M20 49l26 4" stroke={coat.dark} {...LINE} />
      </>
    )
  }
  return <OpenEye coat={coat} />
}
