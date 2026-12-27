import { Outlet } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { PageTitle } from '@/shared/ui/page-title'
import { SectionNav } from '@/shared/ui/section-nav'

export function MoneyLayout() {
  return (
    <>
      <PageTitle title={messages.tabs.money} />
      <SectionNav
        label={messages.tabs.money}
        sections={[
          { to: '/money', label: messages.money.tabs.transactions },
          { to: '/money/plan', label: messages.money.tabs.plan },
          { to: '/money/summary', label: messages.money.tabs.summary },
          { to: '/money/accounts', label: messages.money.tabs.accounts },
        ]}
      />
      <Outlet />
    </>
  )
}
