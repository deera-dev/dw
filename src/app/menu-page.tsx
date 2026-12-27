import { messages } from '@/shared/messages'
import { useSessionStore } from '@/shared/session/session-store'
import { PageTitle } from '@/shared/ui/page-title'

export function MenuPage() {
  const signOut = useSessionStore((state) => state.signOut)
  return (
    <>
      <PageTitle title={messages.tabs.menu} />
      <button
        type="button"
        onClick={signOut}
        className="min-h-15 border-line border-b px-gutter text-left font-bold active:bg-raised"
      >
        {messages.actions.signOut}
      </button>
    </>
  )
}
