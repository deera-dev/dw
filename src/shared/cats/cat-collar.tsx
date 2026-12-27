import type { Collar } from './cat-look'

const NECK = 'M62 106C76 130 124 130 138 106'
const SCARF =
  'M59 104C76 126 124 126 141 104l2 11c-10 14-26 18-34 20l-9 12l-9-12c-8-2-24-6-34-20z'
const FLOWERS = [
  { x: 72, y: 122 },
  { x: 100, y: 132 },
  { x: 128, y: 122 },
]

export function CatCollar({ kind }: { kind: Collar }) {
  if (kind === 'chain') {
    return (
      <path
        d={NECK}
        transform="translate(0 2)"
        fill="none"
        stroke="#a9adb6"
        strokeWidth="4.5"
        strokeDasharray="5 2.5"
        strokeLinecap="round"
      />
    )
  }
  return (
    <>
      <path d={SCARF} fill="#1f6a55" />
      {FLOWERS.map(({ x, y }) => (
        <g key={x} transform={`translate(${x} ${y})`} fill="#f2918a">
          {[0, 72, 144, 216, 288].map((turn) => (
            <circle key={turn} cy="-4" r="3.2" transform={`rotate(${turn})`} />
          ))}
          <circle r="2" fill="#f6dc9a" />
        </g>
      ))}
    </>
  )
}
