import type { Tables } from '@/lib/database.types'
import { messages } from '@/shared/messages'

export type MailOrigin = Tables<'mail_origins'>

export type ShopCategory = Pick<Tables<'shop_categories'>, 'match_key' | 'category'>

export type Rule = {
  id: string
  table: 'transfer_rules' | 'category_rules' | 'known_parties' | 'shop_categories'
  name: string
  result: string
}

type Learned = {
  transferRules: Tables<'transfer_rules'>[]
  categoryRules: Tables<'category_rules'>[]
  knownParties: Tables<'known_parties'>[]
  shopCategories: ShopCategory[]
}

export function listRules(
  { transferRules, categoryRules, knownParties, shopCategories }: Learned,
  accountName: (id: string) => string | undefined,
): Rule[] {
  const { fromAccount, toAccount, ownParty, otherParty, guessedAs } = messages.automation
  const transfers = transferRules.map(({ id, match_key, direction, account_id }) => ({
    id,
    table: 'transfer_rules' as const,
    name: match_key,
    result: (direction === 'in' ? fromAccount : toAccount)(accountName(account_id) ?? ''),
  }))
  const categories = categoryRules.map(({ id, match_key, category }) => ({
    id,
    table: 'category_rules' as const,
    name: match_key,
    result: category,
  }))
  const parties = knownParties.map(({ match_key, is_own }) => ({
    id: match_key,
    table: 'known_parties' as const,
    name: match_key,
    result: is_own ? ownParty : otherParty,
  }))
  const chosen = new Set(categoryRules.map(({ match_key }) => match_key))
  const guesses = shopCategories
    .filter(({ match_key }) => !chosen.has(match_key))
    .map(({ match_key, category }) => ({
      id: match_key,
      table: 'shop_categories' as const,
      name: match_key,
      result: guessedAs(category ?? ''),
    }))
  return [...transfers, ...categories, ...parties, ...guesses].sort((a, b) =>
    a.name.localeCompare(b.name),
  )
}
