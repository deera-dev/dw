import { messages } from '../messages'
import { Cat } from './cat'

const { names } = messages.cats

export function BothCats() {
  return (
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
  )
}
