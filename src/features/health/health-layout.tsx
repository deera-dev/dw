import { Outlet } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { SectionNav } from '@/shared/ui/section-nav'

export function HealthLayout() {
  return (
    <>
      <BackTitle title={messages.menu.health} to="/menu" />
      <SectionNav
        label={messages.menu.health}
        sections={[
          { to: '/health', label: messages.health.tabs.body },
          { to: '/health/exercise', label: messages.health.tabs.exercise },
          { to: '/health/pregnancy', label: messages.health.tabs.pregnancy },
        ]}
      />
      <Outlet />
    </>
  )
}
