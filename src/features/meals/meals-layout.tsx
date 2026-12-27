import { Outlet } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { PageTitle } from '@/shared/ui/page-title'
import { SectionNav } from '@/shared/ui/section-nav'

export function MealsLayout() {
  return (
    <>
      <PageTitle title={messages.tabs.meals} />
      <SectionNav
        label={messages.tabs.meals}
        sections={[
          { to: '/meals', label: messages.meals.tabs.plan },
          { to: '/meals/shopping', label: messages.meals.tabs.shopping },
          { to: '/meals/recipes', label: messages.meals.tabs.recipes },
        ]}
      />
      <Outlet />
    </>
  )
}
