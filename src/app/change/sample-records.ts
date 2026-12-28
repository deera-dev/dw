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
