import { toDateKey } from '@/shared/local-date'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { computeTotalWealth, listUnknownBalances } from '../../account-balance'
import { useAccounts, useAllTransactions, useTransfers } from '../../use-finance'
import type { MoneyPlan } from '../plan'
import { acceptDraft } from './accept-draft'
import { draftMoney, draftReadyOn, type MoneyDraft } from './money-draft'

const SET_ASIDE = ['tabungan', 'saham']

type MoneyNow = { amount: number | null; withoutBalance: string[] }

type DraftState = {
  draft: MoneyDraft | null
  readyOn: string | null
  withoutBalance: string[]
}

export function useMoneyNow(): MoneyNow {
  const { data: accounts = [] } = useAccounts()
  const { data: transactions } = useAllTransactions()
  const { data: transfers } = useTransfers()
  const spendable = accounts.filter(({ type }) => !SET_ASIDE.includes(type))
  const withoutBalance = listUnknownBalances(spendable)
  const isKnown = transactions && transfers && spendable.length > 0
  return {
    amount:
      isKnown && withoutBalance.length === 0
        ? computeTotalWealth(spendable, transactions, transfers)
        : null,
    withoutBalance,
  }
}

export function useMoneyDraft(plan: MoneyPlan | null | undefined): DraftState {
  const { data: transactions } = useAllTransactions()
  const { amount, withoutBalance } = useMoneyNow()
  if (plan === undefined || !transactions) {
    return { draft: null, readyOn: null, withoutBalance: [] }
  }
  const today = toDateKey(new Date())
  const situation = { plan, transactions, moneyNow: amount ?? 0, today }
  const draft = draftMoney(situation)
  const isWaiting = !draft && !plan?.pockets.length
  return {
    draft,
    readyOn: isWaiting ? draftReadyOn(situation) : null,
    withoutBalance,
  }
}

export const useAcceptDraft = () =>
  useSave(acceptDraft, [
    queryKeys.moneyPlan,
    queryKeys.moneyTodo,
    queryKeys.purchaseAdvice,
  ])
