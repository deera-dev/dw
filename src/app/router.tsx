import { createRoute, createRouter, type RouterHistory } from '@tanstack/react-router'
import { DocumentsPage } from '@/features/documents/documents-page'
import { ErrandsPage } from '@/features/errands/errands-page'
import { FactsPage } from '@/features/facts/facts-page'
import { BodyPage } from '@/features/health/body/body-page'
import { ExercisePage } from '@/features/health/exercise/exercise-page'
import { HealthLayout } from '@/features/health/health-layout'
import { PregnancyPage } from '@/features/health/pregnancy/pregnancy-page'
import { HistoryPage } from '@/features/history/history-page'
import { MailPage } from '@/features/mail/mail-page'
import { MapPage } from '@/features/map/map-page'
import { MealsLayout } from '@/features/meals/meals-layout'
import { PlanPage } from '@/features/meals/plan-page'
import { RecipePage } from '@/features/meals/recipe-page'
import { RecipesPage } from '@/features/meals/recipes-page'
import { CalendarLayout } from '@/features/reminders/calendar-layout'
import { CalendarPage } from '@/features/reminders/calendar-page'
import { DatesPage } from '@/features/reminders/dates-page'
import { RemindersPage } from '@/features/reminders/reminders-page'
import { NotificationsPage } from '@/features/settings/notifications-page'
import { SettingsPage } from '@/features/settings/settings-page'
import { PlacesPage } from '@/features/travel/places-page'
import { PlansPage } from '@/features/travel/plans-page'
import { TravelLayout } from '@/features/travel/travel-layout'
import { readDateSearch } from '@/shared/date-search'
import { NotesPage } from './capture/notes-page'
import { ChatPage } from './chat/chat-page'
import { HomePage } from './home/home-page'
import { MenuPage } from './menu-page'
import { moneyRoutes } from './money-routes'
import { ErrorPage, NotFoundPage } from './pages'
import { rootRoute } from './root-route'
import { SearchPage } from './search/search-page'
import { ShoppingPage } from './shopping/shopping-page'
import { TripPage } from './trip-page'

const mealsRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'meals',
  component: MealsLayout,
})

const calendarRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'calendar',
  component: CalendarLayout,
})

const healthRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/health',
  component: HealthLayout,
})

const travelRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'travel',
  component: TravelLayout,
})

const routeTree = rootRoute.addChildren([
  createRoute({ getParentRoute: () => rootRoute, path: '/', component: HomePage }),
  ...moneyRoutes,
  mealsRoute.addChildren([
    createRoute({
      getParentRoute: () => mealsRoute,
      path: '/meals',
      validateSearch: readDateSearch,
      component: PlanPage,
    }),
    createRoute({
      getParentRoute: () => mealsRoute,
      path: '/meals/recipes',
      component: RecipesPage,
    }),
    createRoute({
      getParentRoute: () => mealsRoute,
      path: '/meals/shopping',
      component: ShoppingPage,
    }),
  ]),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/meals/recipes/$recipeId',
    component: RecipePage,
  }),
  calendarRoute.addChildren([
    createRoute({
      getParentRoute: () => calendarRoute,
      path: '/calendar',
      validateSearch: readDateSearch,
      component: CalendarPage,
    }),
    createRoute({
      getParentRoute: () => calendarRoute,
      path: '/calendar/reminders',
      component: RemindersPage,
    }),
    createRoute({
      getParentRoute: () => calendarRoute,
      path: '/calendar/dates',
      component: DatesPage,
    }),
  ]),
  healthRoute.addChildren([
    createRoute({ getParentRoute: () => healthRoute, path: '/', component: BodyPage }),
    createRoute({
      getParentRoute: () => healthRoute,
      path: '/exercise',
      component: ExercisePage,
    }),
    createRoute({
      getParentRoute: () => healthRoute,
      path: '/pregnancy',
      component: PregnancyPage,
    }),
  ]),
  travelRoute.addChildren([
    createRoute({
      getParentRoute: () => travelRoute,
      path: '/travel',
      component: PlansPage,
    }),
    createRoute({
      getParentRoute: () => travelRoute,
      path: '/travel/places',
      component: PlacesPage,
    }),
  ]),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/travel/$planId',
    component: TripPage,
  }),
  createRoute({ getParentRoute: () => rootRoute, path: '/chat', component: ChatPage }),
  createRoute({ getParentRoute: () => rootRoute, path: '/notes', component: NotesPage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/errands',
    component: ErrandsPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/facts',
    component: FactsPage,
  }),
  createRoute({ getParentRoute: () => rootRoute, path: '/mail', component: MailPage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/documents',
    component: DocumentsPage,
  }),
  createRoute({ getParentRoute: () => rootRoute, path: '/map', component: MapPage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/history',
    component: HistoryPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/settings',
    component: SettingsPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/settings/notifications',
    component: NotificationsPage,
  }),
  createRoute({ getParentRoute: () => rootRoute, path: '/menu', component: MenuPage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/search',
    validateSearch: ({ q }: Record<string, unknown>) =>
      typeof q === 'string' && q ? { q } : {},
    component: SearchPage,
  }),
])

export function createAppRouter(history?: RouterHistory) {
  return createRouter({
    routeTree,
    ...(history && { history }),
    scrollRestoration: true,
    defaultNotFoundComponent: NotFoundPage,
    defaultErrorComponent: ErrorPage,
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
