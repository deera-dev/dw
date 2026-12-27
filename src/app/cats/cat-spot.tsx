import { Link } from '@tanstack/react-router'
import { Cat } from '@/shared/cats/cat'
import type { CatMood, CatName } from '@/shared/cats/moods'
import { messages } from '@/shared/messages'
import type { Subject } from './subjects'
import { useDataState } from './use-data-state'

const HEIGHT = { joji: 'h-20', jejen: 'h-22' }

export type CatNews = { mood: CatMood; words?: string | undefined }

type CatSpotProps = CatNews & { who: CatName; subject: Subject; question?: string }

export function CatSpot({ who, subject, question, ...news }: CatSpotProps) {
  const dataState = useDataState()
  const { mood, words }: CatNews =
    dataState === 'ready'
      ? news
      : {
          mood: 'thinking',
          words: dataState === 'failed' ? messages.cats.notLoaded : undefined,
        }
  return (
    <Link
      to="/chat"
      state={{ about: { subject, ...(question && { question }) } }}
      className="press relative z-10 mx-gutter -mt-3 -mb-1 flex items-end justify-between gap-3"
    >
      <span className="min-w-0 pb-4">
        {words ? <span className="block break-words font-bold">{words}</span> : null}{' '}
        <span className="block text-muted text-sm">
          {messages.cats.talkTo(messages.cats.names[who])}
        </span>
      </span>
      <Cat
        key={dataState}
        who={who}
        mood={mood}
        pose="whole"
        alt=""
        className={`w-auto ${HEIGHT[who]} ${dataState === 'waiting' ? 'late-in' : ''}`}
      />
    </Link>
  )
}
