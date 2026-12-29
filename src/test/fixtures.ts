import type { Session } from '@supabase/supabase-js'

export const session = {
  user: { id: 'first', email: 'denny@deera.id' },
} as Session

function profile(id: string, name: string) {
  return {
    id,
    name,
    birth_date: null,
    marriage_date: null,
    gender: null,
    height_cm: 170,
    is_smoker: false,
    cigarette_pack_price: 0,
    cigarettes_per_pack: 12,
    daily_water_target_glasses: 8,
    weekly_exercise_target_minutes: 150,
    notify_digest: true,
    notify_urgent: true,
    push_token: null,
    created_at: '2026-01-01T00:00:00Z',
  }
}

export const profiles = [profile('first', 'denny'), profile('second', 'wulan')]

export const nothingPrepared: Record<string, unknown> = {
  document_access: {
    hasPin: true,
    changedBy: 'first',
    changedAt: '2026-12-01T03:00:00Z',
    openSeconds: 300,
    lockedSeconds: 0,
  },
  menu_automation: { status: 'on', needed: 3 },
  plan_automation: {
    status: 'divided',
    isOn: true,
    isUndone: false,
    hasManyQuestions: false,
    filledAt: null,
  },
  staples_overview: { staples: [], ask: null },
  order_ideas: {
    date: '2026-12-10',
    meal: 'siang',
    isChosen: false,
    room: null,
    ideas: [],
  },
}
