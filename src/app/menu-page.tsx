import { disconnectThisPhone } from '@/features/settings/push-device'
import { messages } from '@/shared/messages'
import { useSessionStore } from '@/shared/session/session-store'
import { PageTitle } from '@/shared/ui/page-title'
import { FeatureGroups } from './features/feature-groups'

export function MenuPage() {
  const signOut = useSessionStore((state) => state.signOut)

  async function leave() {
    await disconnectThisPhone().catch(() => undefined)
    await signOut()
  }

  return (
    <div className="flex flex-col pb-8">
      <PageTitle title={messages.tabs.menu} />
      <div className="px-gutter">
        <FeatureGroups />
      </div>
      <button
        type="button"
        onClick={leave}
        className="press mt-6 min-h-13 self-center rounded-full px-6 font-bold text-muted"
      >
        {messages.actions.signOut}
      </button>
    </div>
  )
}
