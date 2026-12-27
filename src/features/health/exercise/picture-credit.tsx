import { messages } from '@/shared/messages'

const SOURCES = [
  { name: 'Everkinetic', address: 'https://github.com/everkinetic/data' },
  { name: 'Bryl Lim', address: 'https://github.com/bryllim/workout-guide' },
  {
    name: 'CC BY-SA 4.0',
    address: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
]

export function PictureCredit() {
  return (
    <p className="flex flex-wrap gap-x-3 px-gutter pt-5 text-faint text-sm">
      {messages.health.pictureSources}
      {SOURCES.map(({ name, address }) => (
        <a
          key={name}
          href={address}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4"
        >
          {name}
        </a>
      ))}
    </p>
  )
}
