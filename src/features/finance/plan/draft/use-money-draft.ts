import { toDateKey } from '@/shared/local-date'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import { computeAccountBalance } from '../../account-balance'
import { useAccounts, useAllTransactions, useTransfers } from '../../use-finance'
import type { MoneyPlan } from '../plan'
import { acceptDraft } from './accept-draft'
import { draftMoney, draftReadyOn, type MoneyDraft } from './money-draft'

const SET_ASIDE = ['tabungan', 'saham']

type DraftState = { draft: MoneyDraft | null; readyOn: string | null }

export function useMoneyNow(): number | null {
  const { data: accounts } = useAccounts()
  const { data: transactions } = useAllTransactions()
  const { data: transfers } = useTransfers()
  if (!accounts?.length || !transactions || !transfers) return null
  return accounts
    .filter(({ type }) => !SET_ASIDE.includes(type))
    .reduce(
      (total, account) => total + computeAccountBalance(account, transactions, transfers),
      0,
    )
}

export function useMoneyDraft(plan: MoneyPlan | null | undefined): DraftState {
  const { data: transactions } = useAllTransactions()
  const moneyNow = useMoneyNow()
  if (plan === undefined || !transactions || moneyNow === null) {
    return { draft: null, readyOn: null }
  }
  const situation = { plan, transactions, moneyNow, today: toDateKey(new Date()) }
  const draft = draftMoney(situation)
  const isWaiting = !draft && !plan?.pockets.length
  return { draft, readyOn: isWaiting ? draftReadyOn(situation) : null }
}

export const useAcceptDraft = () =>
  useSave(acceptDraft, [
    queryKeys.moneyPlan,
    queryKeys.moneyTodo,
    queryKeys.purchaseAdvice,
  ])
