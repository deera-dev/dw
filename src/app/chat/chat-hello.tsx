import { BothCats } from '@/shared/cats/both-cats'
import { messages } from '@/shared/messages'

export function ChatHello() {
  return (
    <li className="flex flex-col gap-5">
      <BothCats />
      <p>{messages.chat.hello}</p>
    </li>
  )
}
