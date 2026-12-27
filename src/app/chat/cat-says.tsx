import type { ReactNode } from 'react'
import { Cat } from '@/shared/cats/cat'
import type { CatMood, CatName } from '@/shared/cats/moods'
import { messages } from '@/shared/messages'

type CatSaysProps = { who: CatName; mood: CatMood; children: ReactNode }

export function CatSays({ who, mood, children }: CatSaysProps) {
  return (
    <li className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Cat who={who} mood={mood} pose="head" alt="" className="size-14" />
        <p className="font-bold text-faint text-sm">{messages.chat.names[who]}</p>
      </div>
      {children}
    </li>
  )
}
