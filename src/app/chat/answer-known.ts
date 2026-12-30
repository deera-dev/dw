import { fetchPlan } from '@/features/finance/plan/api'
import { isPaid } from '@/features/finance/plan/plan'
import { directionOf } from '@/features/finance/signed-amount'
import { dateOf } from '@/features/finance/transaction-list'
import { fetchMealPlans } from '@/features/meals/api'
import { loadShoppingList } from '@/features/meals/shopping/load-list'
import { fetchOccurrences } from '@/features/reminders/api'
import { formatDay, formatRupiah, formatTime } from '@/shared/format'
import { addDays, addMonths, startOfWeek, toDateKey, toIso } from '@/shared/local-date'
import { resemblesText } from '@/shared/match-text'
import { messages } from '@/shared/messages'
import { answerFact } from './answer-fact'
import type { KnownQuestion } from './known-question'
import { loadBalances, loadTransactions } from './tools/records'
import { compareSpending } from './tools/spending'
import type { ToolContext } from './tools/tool'
import type { CatReply, Row } from './turn'

const MOST_ROWS = 12
const MOST_CATEGORIES = 3

const text = messages.chat.known

type Answerers = {
  [Kind in KnownQuestion['kind']]: (
    question: Extract<KnownQuestion, { kind: Kind }>,
    context: ToolContext,
  ) => Promise<CatReply | null>
}

const joji = (say: string[], rows: Row[] = []): CatReply => ({
  from: 'joji',
  mood: 'calm',
  say,
  rows: rows.slice(0, MOST_ROWS),
})

const jejen = (say: string[], rows: Row[] = []): CatReply => ({
  from: 'jejen',
  mood: 'happy',
  say,
  rows: rows.slice(0, MOST_ROWS),
})

const isSameName = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase()

async function compare(period: 'week' | 'month', context: ToolContext) {
  const today = toDateKey(context.now)
  const month = today.slice(0, 7)
  const asked =
    period === 'week'
      ? { from: startOfWeek(today), to: addDays(startOfWeek(today), 6) }
      : { from: `${month}-01`, to: addDays(`${addMonths(month, 1)}-01`, -1) }
  return compareSpending(await loadTransactions(context), asked, today)
}

const answerers: Answerers = {
  left: async ({ pocket: wanted }) => {
    const plan = await fetchPlan(undefined)
    const pocket =
      plan?.pockets.find(({ name }) => isSameName(name, wanted)) ??
      plan?.pockets.find(({ categories }) =>
        categories.some((category) => isSameName(category, wanted)),
      )
    if (!pocket) return null
    const { name, available, carried, allocated, spent } = pocket
    const amount = formatRupiah(Math.abs(available))
    return {
      ...joji(
        [
          available < 0 ? text.over(amount) : text.left(amount),
          text.plannedAndSpent(formatRupiah(carried + allocated), formatRupiah(spent)),
        ],
        isSameName(name, wanted) ? [] : [{ label: wanted, value: name }],
      ),
      mood: available < 0 ? 'hissing' : 'calm',
    }
  },
  bills: async (_question, { now }) => {
    const plan = await fetchPlan(undefined)
    if (!plan) return null
    const bills = plan.pockets.filter((pocket) => pocket.kind === 'bill')
    const unpaid = bills.filter((pocket) => !isPaid(pocket))
    if (bills.length === 0) return null
    if (unpaid.length === 0) return { ...joji([text.noBills]), mood: 'happy' }
    const today = toDateKey(now)
    return joji(
      [text.bills(unpaid.length)],
      unpaid.map(({ name, allocated, dueOn }) => ({
        label: dueOn ? `${name}, ${formatDay(dueOn, today)}` : name,
        value: formatRupiah(allocated),
      })),
    )
  },
  waste: async ({ period }, context) => {
    const { categories } = await compare(period, context)
    const [first] = categories
    if (!first) return joji([text.nothingSpent])
    const rows = categories.slice(0, MOST_CATEGORIES).map(({ name, spent, usual }) => ({
      label: name,
      value:
        usual === null
          ? formatRupiah(spent)
          : text.besideUsual(formatRupiah(spent), formatRupiah(usual)),
    }))
    if (first.usual === null) {
      return joji([text.most(first.name), text.usualUnknown], rows)
    }
    const above = ({ spent, usual }: typeof first) => spent - (usual ?? 0)
    const [worst = first] = categories.toSorted((a, b) => above(b) - above(a))
    if (above(worst) <= 0) {
      return { ...joji([text.calm, text.notAbove], rows), mood: 'happy' }
    }
    const say = [text.worst(worst.name), text.above(formatRupiah(above(worst)))]
    return { ...joji(say, rows), mood: 'hissing' }
  },
  spent: async ({ period }, context) => {
    const { total } = await compare(period, context)
    if (total.spent === 0) return joji([text.nothingSpent])
    const usual =
      total.usual === null ? text.usualUnknown : text.usual(formatRupiah(total.usual))
    return joji([text.spent(formatRupiah(total.spent)), usual])
  },
  last: async ({ words }, context) => {
    const newest = (await loadTransactions(context)).find(({ category, description }) =>
      resemblesText(`${category} ${description ?? ''}`, words),
    )
    if (!newest) return null
    const day = dateOf(newest)
    const spoken = formatDay(day, toDateKey(context.now))
    return joji(
      [text.last(spoken)],
      [
        {
          label: newest.description || newest.category,
          value: formatRupiah(newest.amount),
          flow: { direction: directionOf(newest.type), amount: newest.amount },
        },
      ],
    )
  },
  schedule: async ({ daysAhead }, { now }) => {
    const day = addDays(toDateKey(now), daysAhead)
    const [reminders, meals] = await Promise.all([
      fetchOccurrences(toIso(day), toIso(addDays(day, 1))),
      fetchMealPlans(day, day),
    ])
    const rows = [
      ...reminders.map(({ title, occurs_at: time }) => ({
        label: formatTime(time),
        value: title,
      })),
      ...meals.map(({ meal_type: meal, menu_description: menu }) => ({
        label: messages.mealTypes[meal as keyof typeof messages.mealTypes] ?? meal,
        value: menu,
      })),
    ]
    return rows.length === 0
      ? jejen([text.nothingPlanned])
      : jejen([text.planned(rows.length)], rows)
  },
  shopping: async () => {
    const items = await loadShoppingList()
    const open = items.filter((item) => !item.is_done)
    if (open.length === 0) return jejen([text.nothingToBuy])
    return jejen([
      text.toBuy(open.length),
      `${open.map(({ title }) => title).join(', ')}.`,
    ])
  },
  fact: answerFact,
  features: async () => ({ ...jejen([text.features]), showsFeatures: true }),
  balance: async ({ account }, context) => {
    const balances = await loadBalances(context)
    const asked = account
      ? balances.filter(({ name }) => isSameName(name, account))
      : balances
    if (asked.length === 0) return null
    const known = asked.flatMap(({ balance }) => balance ?? [])
    if (known.length === 0) return joji([messages.money.balanceUnknown])
    const total = known.reduce((sum, balance) => sum + balance, 0)
    const rows = asked.map(({ name, balance }) => ({
      label: name,
      value: balance === null ? messages.money.balanceUnknown : formatRupiah(balance),
    }))
    return joji([text.balance(formatRupiah(total))], account ? [] : rows)
  },
}

export function answerKnown<Kind extends KnownQuestion['kind']>(
  question: Extract<KnownQuestion, { kind: Kind }>,
  context: ToolContext,
): Promise<CatReply | null> {
  return answerers[question.kind as Kind](question, context)
}
