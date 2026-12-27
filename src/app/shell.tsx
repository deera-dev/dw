import { Outlet } from '@tanstack/react-router'
import { LoginPage } from '@/features/login/login-page'
import { useLocationSender } from '@/features/map/use-location-sender'
import { useSessionStore } from '@/shared/session/session-store'
import { Loading } from '@/shared/ui/loading'
import { PageCat } from '@/shared/ui/page-cat'
import { SavedNotice } from '@/shared/ui/saved-notice'
import { ScreenCat } from './cats/screen-cat'
import { useRememberOpened } from './features/seen-features'
import { TabBar } from './tab-bar'
import { useOpenedNotification } from './use-opened-notification'
import { useRealtimeSync } from './use-realtime-sync'

export function Shell() {
  const { session, loading } = useSessionStore()
  useRealtimeSync(Boolean(session))
  useLocationSender()
  useOpenedNotification()
  useRememberOpened()

  if (loading) return <Loading />
  if (!session) return <LoginPage />

  return (
    <div className="mx-auto flex min-h-dvh max-w-120 flex-col pt-[env(safe-area-inset-top)]">
      <main className="flex flex-1 flex-col">
        <PageCat value={<ScreenCat />}>
          <Outlet />
        </PageCat>
      </main>
      <SavedNotice />
      <TabBar />
    </div>
  )
}
