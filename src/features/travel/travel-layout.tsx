import { Outlet } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { SectionNav } from '@/shared/ui/section-nav'

export function TravelLayout() {
  return (
    <>
      <BackTitle title={messages.menu.travel} to="/menu" />
      <SectionNav
        label={messages.menu.travel}
        sections={[
          { to: '/travel', label: messages.travel.tabs.plans },
          { to: '/travel/places', label: messages.travel.tabs.places },
        ]}
      />
      <Outlet />
    </>
  )
}
