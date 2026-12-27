import { messages } from '@/shared/messages'
import { LIST_ITEM } from './list-row'

const ROWS = ['w-1/2', 'w-2/3', 'w-2/5']

export function LoadingRows() {
  return (
    <div role="status">
      <span className="sr-only">{messages.loading}</span>
      <ul aria-hidden className="late-in">
        {ROWS.map((width) => (
          <li key={width} className={`${LIST_ITEM} flex h-17 items-center px-4`}>
            <span className={`h-4 rounded-full bg-raised ${width}`} />
          </li>
        ))}
      </ul>
    </div>
  )
}
