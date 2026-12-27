import { messages } from '@/shared/messages'

export function OpenEditor({ title, onOpen }: { title: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      aria-label={messages.capture.changeLine(title)}
      onClick={onOpen}
      className="press mr-5 min-h-11 font-bold text-muted"
    >
      {messages.capture.change}
    </button>
  )
}
