import type { Tables } from '@/lib/database.types'
import { messages } from '@/shared/messages'

export type MailOrigin = Tables<'mail_origins'>

export type Rule = {
  id: string
  table: 'transfer_rules' | 'category_rules'
  name: string
  result: string
}

export function listRules(
  transferRules: Tables<'transfer_rules'>[],
  categoryRules: Tables<'category_rules'>[],
  accountName: (id: string) => string | undefined,
): Rule[] {
  const { fromAccount, toAccount } = messages.automation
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
  return [...transfers, ...categories].sort((a, b) => a.name.localeCompare(b.name))
}
