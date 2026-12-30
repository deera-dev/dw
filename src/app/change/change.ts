import type { TablesUpdate } from '@/lib/database.types'

type Tables = {
  reminders: TablesUpdate<'reminders'>
  meal_plans: TablesUpdate<'meal_plans'>
  shopping_items: TablesUpdate<'shopping_items'>
  travel_plans: TablesUpdate<'travel_plans'>
  errands: TablesUpdate<'errands'>
  household_facts: TablesUpdate<'household_facts'>
}

export type ChangedTable = keyof Tables

export type RowChange = {
  [Table in ChangedTable]: {
    table: Table
    id: string
    before: Tables[Table] | null
    after: Tables[Table] | null
  }
}[ChangedTable]

export type Proposal = {
  id: string
  title: string
  was: string
  becomes: string
  note: string | null
  rows: RowChange[]
}

export type RecordChange = {
  id: string
  choices: Proposal[]
  done: Proposal | null
  isUndone: boolean
  problem: string | null
}
