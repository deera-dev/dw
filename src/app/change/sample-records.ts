import type { Errand } from '@/features/errands/api'
import type { Fact } from '@/features/facts/api'
import type { ListItem } from '@/features/meals/shopping/list'
import type { Tables } from '@/lib/database.types'
import { toIso } from '@/shared/local-date'

export const reminder = (
  id: string,
  title: string,
  day: string,
  time: string,
  recurrence = 'sekali',
): Tables<'reminders'> => ({
  id,
  title,
  bring: [],
  place: null,
  travel_minutes: null,
  category: 'umum',
  created_at: toIso('2026-12-01'),
  created_by: 'first',
  daily_times: null,
  description: null,
  is_active: true,
  is_urgent: true,
  recurrence,
  start_at: toIso(day, time),
})

export const dinner = (id: string, menu: string, day: string): Tables<'meal_plans'> => ({
  id,
  created_at: toIso('2026-12-01'),
  created_by: 'first',
  meal_date: day,
  meal_type: 'malam',
  menu_description: menu,
  recipe_id: null,
  filled_by_dw_at: null,
  is_ordered: false,
})

export const thingToBuy = (id: string, title: string, isFromMenu = false): ListItem => ({
  id,
  title,
  is_done: false,
  cleared_at: null,
  filled_by_dw_at: null,
  isFromMenu,
})

export const errand = (id: string, title: string, day: string | null = null): Errand => ({
  id,
  title,
  assigned_to: 'first',
  created_at: toIso('2026-12-01'),
  created_by: 'second',
  done_at: null,
  done_by: null,
  due_on: day,
  due_time: null,
})

export const fact = (id: string, title: string, patch: Partial<Fact> = {}): Fact => ({
  id,
  title,
  kind: 'service',
  detail: null,
  due_on: null,
  last_done_on: null,
  repeat_months: 3,
  remind_days: 7,
  created_at: toIso('2026-12-01'),
  created_by: 'first',
  ...patch,
})
