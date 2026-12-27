import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import type { CatName } from './turn'

export function CatSays({ who, children }: { who: CatName; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-2">
      <p className="font-bold text-faint text-sm">{messages.chat.names[who]}</p>
      {children}
    </li>
  )
}
