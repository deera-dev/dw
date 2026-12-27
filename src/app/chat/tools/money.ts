import { z } from 'zod'
import { fetchTodo } from '@/features/finance/assistant/api'
import { describeTodo } from '@/features/finance/assistant/describe-todo'
import { fetchPlan } from '@/features/finance/plan/api'
import { isPaid, type Pocket } from '@/features/finance/plan/plan'
import { dateOf } from '@/features/finance/transaction-list'
import { formatDate, formatMonth, formatRupiah } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { resemblesText } from '@/shared/match-text'
import { loadBalances, loadTransactions } from './records'
import { type Compared, compareSpending } from './spending'
import { createTool, dayInput, describeDay } from './tool'

const MOST_FOUND = 15
const MOST_CATEGORIES = 10

function describePocket(pocket: Pocket) {
  const { name, kind, allocated, spent, available, dueOn, targetAmount } = pocket
  return {
    name,
    kind,
    planned: formatRupiah(allocated),
    spent: formatRupiah(spent),
    left: formatRupiah(available),
    ...(kind === 'bill' && { dueOn, isPaid: isPaid(pocket) }),
    ...(targetAmount !== null && { target: formatRupiah(targetAmount) }),
  }
}

function describeCompared({ spent, usual }: Compared) {
  if (usual === null) return { spent: formatRupiah(spent) }
  const word = spent > usual ? 'lebih' : 'kurang'
  return {
    spent: formatRupiah(spent),
    usual: formatRupiah(usual),
    difference:
      spent === usual ? 'sama' : `${word} ${formatRupiah(Math.abs(spent - usual))}`,
  }
}

export const moneyTools = [
  createTool({
    name: 'money_plan',
    description:
      'How the shared money of a month is divided over pockets (pos): what was planned, spent and left in each, and what is not divided yet. Use it for what is left, a budget, bills and saving goals. "month" is YYYY-MM, or null for this month.',
    input: z.object({ month: z.string().nullable() }),
    run: async ({ month }) => {
      const plan = await fetchPlan(month ?? undefined)
      if (!plan) return 'The money has not been divided into pockets yet.'
      return {
        month: formatMonth(plan.month),
        lastDay: formatDate(plan.endsOn),
        income: formatRupiah(plan.income),
        notDivided: formatRupiah(plan.unassigned),
        pockets: plan.pockets.map(describePocket),
      }
    },
  }),
  createTool({
    name: 'money_todo',
    description:
      'What needs doing about money now: bills that are due, pockets that ran over, spending to hold back, purchases that wait for an answer.',
    input: z.object({}),
    run: async (_input, { now }) =>
      (await fetchTodo()).map((todo) => {
        const { title, detail } = describeTodo(todo, toDateKey(now))
        return `${title}. ${detail}`
      }),
  }),
  createTool({
    name: 'spending',
    description:
      'What was spent from one day to another, by category, beside what is usual for such a period. Use it for where the money went and whether it is more than usual. A week starts on Monday.',
    input: z.object({ from: dayInput, to: dayInput }),
    run: async (period, context) => {
      const { from, to, periodsBefore, total, categories } = compareSpending(
        await loadTransactions(context),
        period,
        toDateKey(context.now),
      )
      return {
        from,
        to,
        comparedWith: `${periodsBefore} earlier periods of the same length`,
        total: describeCompared(total),
        categories: categories.slice(0, MOST_CATEGORIES).map((category) => ({
          category: category.name,
          ...describeCompared(category),
        })),
      }
    },
  }),
  createTool({
    name: 'find_transactions',
    description:
      'Finds recorded money by words in the category or the description, such as a shop or a thing, newest first, with the total of all that match. "from" and "to" limit the days, or are null.',
    input: z.object({
      words: z.string(),
      from: dayInput.nullable(),
      to: dayInput.nullable(),
    }),
    run: async ({ words, from, to }, context) => {
      const found = (await loadTransactions(context)).filter((transaction) => {
        const date = dateOf(transaction)
        const text = `${transaction.category} ${transaction.description ?? ''}`
        return (
          (!from || date >= from) && (!to || date <= to) && resemblesText(text, words)
        )
      })
      const sumOf = (type: string) =>
        found.reduce((sum, one) => sum + (one.type === type ? one.amount : 0), 0)
      return {
        count: found.length,
        totalOut: formatRupiah(sumOf('pengeluaran')),
        totalIn: formatRupiah(sumOf('pemasukan')),
        newest: found.slice(0, MOST_FOUND).map((transaction) => ({
          day: describeDay(dateOf(transaction), context.now),
          direction: transaction.type === 'pemasukan' ? 'in' : 'out',
          amount: formatRupiah(transaction.amount),
          category: transaction.category,
          description: transaction.description,
        })),
      }
    },
  }),
  createTool({
    name: 'account_balances',
    description:
      'What should be in each bank account, wallet and in cash now, counted from the records.',
    input: z.object({}),
    run: async (_input, context) => {
      const balances = await loadBalances(context)
      const total = balances.reduce((sum, { balance }) => sum + (balance ?? 0), 0)
      return {
        accounts: balances.map(({ name, balance }) => ({
          name,
          balance: balance === null ? 'not filled in yet' : formatRupiah(balance),
        })),
        totalOfKnownBalances: formatRupiah(total),
      }
    },
  }),
]
