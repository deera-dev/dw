import { fullTitle } from '@/features/documents/document'
import { useDocuments } from '@/features/documents/use-documents'
import { describeFact } from '@/features/facts/fact'
import { useFacts } from '@/features/facts/use-facts'
import type { Transaction } from '@/features/finance/account-balance'
import { directionOf } from '@/features/finance/signed-amount'
import { dateOf } from '@/features/finance/transaction-list'
import { useAccounts, useAllTransactions } from '@/features/finance/use-finance'
import { usePlaces as useSavedPlaces } from '@/features/map/use-map'
import { useRecipes } from '@/features/meals/use-meals'
import { describeSchedule, IMPORTANT_DATE } from '@/features/reminders/reminder-values'
import { useReminders } from '@/features/reminders/use-reminders'
import { usePlaces, usePlans } from '@/features/travel/use-travel'
import { formatDate, formatDay, formatRupiah } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import type { messages } from '@/shared/messages'
import { usePeople } from '@/shared/use-people'
import { features, type Place, type Result } from './features'

type Kind = keyof typeof messages.search.kinds
export type Group = { kind: Kind; results: Result[] }

function toResult(
  id: string,
  title: string,
  details: (string | null | undefined)[],
  place: Place,
): Result {
  const detail = details.filter(Boolean).join(', ')
  return { id, title, detail, words: `${title} ${detail}`, ...place }
}

function fromTransaction(transaction: Transaction, today: string): Result {
  const { id, category, description, amount, type } = transaction
  const result = toResult(
    id,
    category,
    [formatDay(dateOf(transaction), today), description],
    { href: '/money', overlay: id },
  )
  return {
    ...result,
    words: `${result.words} ${formatRupiah(amount)} ${amount}`,
    money: { direction: directionOf(type), amount },
  }
}

export function useRecords(): Group[] {
  const today = toDateKey(new Date())
  const { data: transactions = [] } = useAllTransactions()
  const { data: accounts = [] } = useAccounts()
  const { data: recipes = [] } = useRecipes()
  const { data: reminders = [] } = useReminders()
  const { data: plans = [] } = usePlans()
  const { data: dreams = [] } = usePlaces()
  const { data: places = [] } = useSavedPlaces()
  const { data: facts = [] } = useFacts()
  const { data: documents = [] } = useDocuments()
  const people = usePeople()
  const isDate = ({ category }: { category: string }) => category === IMPORTANT_DATE

  const groups: Group[] = [
    { kind: 'features', results: features },
    {
      kind: 'transactions',
      results: transactions.map((transaction) => fromTransaction(transaction, today)),
    },
    {
      kind: 'accounts',
      results: accounts.map(({ id, name }) =>
        toResult(id, name, [], { href: '/money/accounts', overlay: id }),
      ),
    },
    {
      kind: 'recipes',
      results: recipes.map(({ id, name, ingredients }) =>
        toResult(id, name, [ingredients], {
          href: `/meals/recipes/${id}`,
        }),
      ),
    },
    {
      kind: 'reminders',
      results: reminders
        .filter((reminder) => !isDate(reminder))
        .map((reminder) =>
          toResult(reminder.id, reminder.title, [describeSchedule(reminder)], {
            href: '/calendar/reminders',
            overlay: reminder.id,
          }),
        ),
    },
    {
      kind: 'dates',
      results: reminders.filter(isDate).map(({ id, title, start_at: start }) =>
        toResult(id, title, [formatDate(toDateKey(new Date(start)))], {
          href: '/calendar/dates',
          overlay: id,
        }),
      ),
    },
    {
      kind: 'facts',
      results: facts.map((fact) =>
        toResult(fact.id, fact.title, [describeFact(fact, today)], {
          href: '/facts',
          overlay: fact.id,
        }),
      ),
    },
    {
      kind: 'plans',
      results: plans.map(({ id, destination, planned_date: date }) =>
        toResult(id, destination, [date && formatDate(date)], {
          href: `/travel/${id}`,
        }),
      ),
    },
    {
      kind: 'dreams',
      results: dreams.map(({ id, place_name: name, notes }) =>
        toResult(id, name, [notes], { href: '/travel/places', overlay: id }),
      ),
    },
    {
      kind: 'places',
      results: places.map(({ id, name, notes }) =>
        toResult(id, name, [notes], { href: '/map', overlay: id }),
      ),
    },
    {
      kind: 'documents',
      results: documents.map((document) =>
        toResult(document.id, fullTitle(document, people), [], {
          href: '/documents',
          overlay: document.id,
        }),
      ),
    },
  ]
  return groups
}
