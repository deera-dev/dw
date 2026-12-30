import type { Errand } from '@/features/errands/api'
import type { RowChange } from './change'
import type { Changeable } from './records'

type OnList = Extract<Changeable, { kind: 'shopping' }>['row']

function fromMenu(title: string, isCleared: boolean): RowChange {
  const cleared = isCleared ? { cleared_at: new Date().toISOString() } : {}
  return {
    table: 'shopping_items',
    id: crypto.randomUUID(),
    before: null,
    after: { title, is_done: true, ...cleared },
  }
}

export function finishErrand({ id }: Errand, personId: string): RowChange {
  return {
    table: 'errands',
    id,
    before: { done_at: null, done_by: null },
    after: { done_at: new Date().toISOString(), done_by: personId },
  }
}

export function markBought({ id, title, isFromMenu }: OnList): RowChange {
  if (isFromMenu) return fromMenu(title, false)
  return {
    table: 'shopping_items',
    id,
    before: { is_done: false },
    after: { is_done: true },
  }
}

export function cancelRecord(record: Changeable): RowChange {
  switch (record.kind) {
    case 'reminder':
    case 'date':
      return {
        table: 'reminders',
        id: record.row.id,
        before: { is_active: true },
        after: { is_active: false },
      }
    case 'trip':
      return {
        table: 'travel_plans',
        id: record.row.id,
        before: { status: record.row.status },
        after: { status: 'batal' },
      }
    case 'meal': {
      const { id, meal_date, meal_type, menu_description, recipe_id, is_ordered } =
        record.row
      return {
        table: 'meal_plans',
        id,
        before: { meal_date, meal_type, menu_description, recipe_id, is_ordered },
        after: null,
      }
    }
    case 'errand': {
      const { id, title, assigned_to, due_on, due_time } = record.row
      const before = { title, assigned_to, due_on, due_time }
      return { table: 'errands', id, before, after: null }
    }
    case 'fact': {
      const { id, created_at: _made, created_by: _maker, ...before } = record.row
      return { table: 'household_facts', id, before, after: null }
    }
    case 'shopping': {
      const { id, title, isFromMenu } = record.row
      if (isFromMenu) return fromMenu(title, true)
      return { table: 'shopping_items', id, before: { title }, after: null }
    }
  }
}
