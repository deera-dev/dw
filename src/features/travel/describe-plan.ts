import { formatDate, formatRupiah } from '@/shared/format'
import { daysBetween } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { Plan } from './api'

export function describeDate(plan: Plan): string {
  if (!plan.planned_date) return messages.travel.noDate
  return `${formatDate(plan.planned_date)} ${plan.planned_date.slice(0, 4)}`
}

export function describeTimeLeft(plan: Plan, today: string): string | null {
  if (plan.status !== 'rencana' || !plan.planned_date) return null
  const days = daysBetween(today, plan.planned_date)
  return days >= 0 ? messages.calendar.daysLeft(days) : messages.travel.dayPassed
}

export function describeBudget(plan: Plan): string {
  return plan.budget === null ? messages.travel.noBudget : formatRupiah(plan.budget)
}
