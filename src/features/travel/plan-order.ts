import { daysBetween, toDateKey } from '@/shared/local-date'
import type { Plan } from './api'

const QUIET_DAYS = 60
const STATUS_ORDER = ['rencana', 'selesai', 'batal']

export function orderPlans(plans: Plan[]): Plan[] {
  return [...plans].sort((a, b) => {
    const byStatus = STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
    if (byStatus !== 0) return byStatus
    const dates = (a.planned_date ?? '9999').localeCompare(b.planned_date ?? '9999')
    return a.status === 'rencana' ? dates : -dates
  })
}

export function quietDays(plans: Plan[], today: string): number | null {
  const latest = plans
    .map((plan) => toDateKey(new Date(plan.created_at)))
    .sort()
    .at(-1)
  if (!latest) return null
  const days = daysBetween(latest, today)
  return days >= QUIET_DAYS ? days : null
}
