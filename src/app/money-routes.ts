import { createRoute } from '@tanstack/react-router'
import { AccountsPage } from '@/features/finance/accounts-page'
import { AskPage } from '@/features/finance/assistant/ask-page'
import { readAskSearch } from '@/features/finance/assistant/ask-search'
import { AutomationPage } from '@/features/finance/automation/automation-page'
import { readDaySearch } from '@/features/finance/day-check/day-search'
import { MoneyLayout } from '@/features/finance/money-layout'
import { readMonthSearch } from '@/features/finance/plan/month-search'
import { PlanPage as MoneyPlanPage } from '@/features/finance/plan/plan-page'
import { PocketPage } from '@/features/finance/plan/pocket-page'
import { QuestionPage } from '@/features/finance/question/question-page'
import { readQuestionSearch } from '@/features/finance/question/question-search'
import { ReviewPage } from '@/features/finance/review/review-page'
import { SummaryPage } from '@/features/finance/summary-page'
import { TransactionsPage } from '@/features/finance/transactions-page'
import { MissedPage } from './missed-page'
import { rootRoute } from './root-route'

const moneyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/money',
  component: MoneyLayout,
})

export const moneyRoutes = [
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
    path: '/money/automation',
    component: AutomationPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/money/ask',
    validateSearch: readAskSearch,
    component: AskPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/money/question',
    validateSearch: readQuestionSearch,
    component: QuestionPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/money/missed',
    validateSearch: readDaySearch,
    component: MissedPage,
  }),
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
] as const
