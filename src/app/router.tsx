import {
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from '@tanstack/react-router'
import { AccountsPage } from '@/features/finance/accounts-page'
import { MoneyLayout } from '@/features/finance/money-layout'
import { readMonthSearch } from '@/features/finance/plan/month-search'
import { PlanPage as MoneyPlanPage } from '@/features/finance/plan/plan-page'
import { PocketPage } from '@/features/finance/plan/pocket-page'
import { ReviewPage } from '@/features/finance/review/review-page'
import { SummaryPage } from '@/features/finance/summary-page'
import { TransactionsPage } from '@/features/finance/transactions-page'
import { BodyPage } from '@/features/health/body/body-page'
import { ExercisePage } from '@/features/health/exercise/exercise-page'
import { HealthLayout } from '@/features/health/health-layout'
import { MealsLayout } from '@/features/meals/meals-layout'
import { PlanPage } from '@/features/meals/plan-page'
import { RecipePage } from '@/features/meals/recipe-page'
import { RecipesPage } from '@/features/meals/recipes-page'
import { CalendarLayout } from '@/features/reminders/calendar-layout'
import { CalendarPage } from '@/features/reminders/calendar-page'
import { DatesPage } from '@/features/reminders/dates-page'
import { RemindersPage } from '@/features/reminders/reminders-page'
import { readDateSearch } from '@/shared/date-search'
import { HomePage } from './home/home-page'
import { MenuPage } from './menu-page'
import { ErrorPage, NotFoundPage } from './pages'
import { Shell } from './shell'

const rootRoute = createRootRoute({ component: Shell })

const moneyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/money',
  component: MoneyLayout,
})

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

const routeTree = rootRoute.addChildren([
  createRoute({ getParentRoute: () => rootRoute, path: '/', component: HomePage }),
  moneyRoute.addChildren([
    createRoute({
      getParentRoute: () => moneyRoute,
      path: '/',
      component: TransactionsPage,
    }),
    createRoute({
      getParentRoute: () => moneyRoute,
      path: '/plan',
      validateSearch: readMonthSearch,
      component: MoneyPlanPage,
    }),
    createRoute({
      getParentRoute: () => moneyRoute,
      path: '/summary',
      component: SummaryPage,
    }),
    createRoute({
      getParentRoute: () => moneyRoute,
      path: '/accounts',
      component: AccountsPage,
    }),
  ]),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/money/review',
    component: ReviewPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/money/plan/$pocketId',
    validateSearch: readMonthSearch,
    component: PocketPage,
  }),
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
  ]),
  createRoute({ getParentRoute: () => rootRoute, path: '/menu', component: MenuPage }),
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
