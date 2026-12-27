import { messages } from '@/shared/messages'
import { useRestoreShopping, useShopping } from './use-shopping'

const text = messages.meals.shopping

export function JustBought() {
  const { all } = useShopping()
  const restore = useRestoreShopping()
  const bought = all?.filter((item) => item.cleared_at) ?? []
  if (bought.length === 0) return null
  return (
    <details className="panel mt-4 py-0">
      <summary className="flex min-h-15 cursor-pointer items-center font-bold">
        {text.justBought(bought.length)}
      </summary>
      <ul className="pb-3">
        {bought.map(({ id, title }) => (
          <li key={id} className="flex min-h-13 items-center justify-between gap-3">
            <span className="min-w-0 break-words">{title}</span>
            <button
              type="button"
              aria-label={text.putBackItem(title)}
              disabled={restore.isPending}
              onClick={() => restore.mutate(id)}
              className="pill"
            >
              {text.putBack}
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}
