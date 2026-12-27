const SHAPES = {
  home: 'M4 11.2 12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.2H9v5.2H5.5A1.5 1.5 0 0 1 4 19z',
  money:
    'M4 7.5A2.5 2.5 0 0 1 6.5 5H17v3M4 7.5V17a2.5 2.5 0 0 0 2.5 2.5h12A1.5 1.5 0 0 0 20 18V9.5A1.5 1.5 0 0 0 18.5 8H5M16 13.7h.01',
  meals:
    'M7 4v16M4 4v4.5a3 3 0 0 0 6 0V4M17 20v-6.5M17 4c-2 1-3 3.2-3 5.8 0 2 1.2 3.7 3 3.7z',
  calendar:
    'M6.5 5.5h11A2.5 2.5 0 0 1 20 8v9.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5V8a2.5 2.5 0 0 1 2.5-2.5zM8.5 3.5v4M15.5 3.5v4M4 11h16',
  more: 'M7.5 4.5h0a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM16.5 4.5h0a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM7.5 13.5h0a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM16.5 13.5h0a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  search: 'M10.5 4h0a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5 20 20',
  tune: 'M4 7h16M7 12h10M10 17h4',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  bell: 'M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5zM10 20.5h4',
  scale:
    'M6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11A2.5 2.5 0 0 1 6.5 4zM8 10.5a5 5 0 0 1 8 0M12 11.5l1.5-2.5',
  heart:
    'M12 19.5S4 14.8 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3c0 5.5-8 10.2-8 10.2z',
  travel:
    'M4 9.5A1.5 1.5 0 0 1 5.5 8h13A1.5 1.5 0 0 1 20 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M4 13.5h16',
  map: 'M12 20.5s6.5-5.6 6.5-10.5a6.5 6.5 0 0 0-13 0c0 4.900 6.5 10.5 6.5 10.5zM12 8h0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  note: 'M6.5 4h11A1.5 1.5 0 0 1 19 5.5V15l-5 5H6.5A1.5 1.5 0 0 1 5 18.5v-13A1.5 1.5 0 0 1 6.5 4zM14 20v-5h5M8.5 9h7M8.5 12.5h4',
  chat: 'M6.5 5h11A2.5 2.5 0 0 1 20 7.5v6a2.5 2.5 0 0 1-2.5 2.5H12l-4.500 4v-4h-1A2.5 2.5 0 0 1 4 13.5v-6A2.5 2.5 0 0 1 6.500 5zM8.5 9h7M8.5 12h4',
  camera:
    'M5.5 7.5H8L9.5 5h5L16 7.5h2.5A1.5 1.5 0 0 1 20 9v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18V9a1.5 1.5 0 0 1 1.5-1.5zM12 10h0a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  history: 'M12 4h0a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4.5l3 1.5',
  settings:
    'M4 7.5h8M18 7.5h2M15 5h0a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM4 16.5h2M12 16.5h8M9 14h0a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
} as const

export type IconName = keyof typeof SHAPES

type IconProps = { name: IconName; className?: string }

export function Icon({ name, className = 'size-6' }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={SHAPES[name]} />
    </svg>
  )
}
