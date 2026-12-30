import { messages } from '@/shared/messages'
import { SourceCredit } from '@/shared/ui/source-credit'

const SOURCES = [
  { name: 'Everkinetic', address: 'https://github.com/everkinetic/data' },
  { name: 'Bryl Lim', address: 'https://github.com/bryllim/workout-guide' },
  {
    name: 'CC BY-SA 4.0',
    address: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
]

export function PictureCredit() {
  return <SourceCredit label={messages.health.pictureSources} sources={SOURCES} />
}
