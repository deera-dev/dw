import {
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from '@tanstack/react-router'
import { AccountsPage } from '@/features/finance/accounts-page'
import { MoneyLayout } from '@/features/finance/money-layout'
import { SummaryPage } from '@/features/finance/summary-page'
import { TransactionsPage } from '@/features/finance/transactions-page'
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
      path: '/summary',
      component: SummaryPage,
    }),
    createRoute({
      getParentRoute: () => moneyRoute,
      path: '/accounts',
      component: AccountsPage,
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
