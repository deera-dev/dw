import { Outlet } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { PageTitle } from '@/shared/ui/page-title'
import { SectionNav } from '@/shared/ui/section-nav'

export function CalendarLayout() {
  return (
    <>
      <PageTitle title={messages.tabs.calendar} />
      <SectionNav
        label={messages.tabs.calendar}
        sections={[
          { to: '/calendar', label: messages.calendar.tabs.month },
          { to: '/calendar/reminders', label: messages.calendar.tabs.reminders },
          { to: '/calendar/dates', label: messages.calendar.tabs.dates },
        ]}
      />
      <Outlet />
    </>
  )
}
