import { Cat } from '@/shared/cats/cat'
import { messages } from '@/shared/messages'

const { hello, names } = messages.chat

export function ChatHello() {
  return (
    <li className="flex flex-col gap-5">
      <div className="mx-auto flex w-full max-w-sm items-end">
        <Cat
          who="joji"
          mood="calm"
          pose="whole"
          alt={names.joji}
          className="h-auto w-3/5"
        />
        <Cat
          who="jejen"
          mood="curious"
          pose="whole"
          alt={names.jejen}
          className="h-auto w-2/5"
        />
      </div>
      <p>{hello}</p>
    </li>
  )
}
