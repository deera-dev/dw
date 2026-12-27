import { useQueryClient } from '@tanstack/react-query'
import { messages } from '@/shared/messages'

export function LoadError() {
  const queryClient = useQueryClient()
  return (
    <div role="alert" className="flex items-center justify-between gap-4 py-2">
      <p>{messages.errors.notLoaded}</p>
      <button
        type="button"
        className="pill"
        onClick={() => queryClient.refetchQueries({ type: 'active' })}
      >
        {messages.actions.retry}
      </button>
    </div>
  )
}
