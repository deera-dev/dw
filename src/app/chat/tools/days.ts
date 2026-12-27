import { z } from 'zod'
import { fetchMealPlans } from '@/features/meals/api'
import { fetchShoppingItems } from '@/features/meals/shopping/api'
import { fetchOccurrences } from '@/features/reminders/api'
import { fetchPlans } from '@/features/travel/api'
import { formatTime } from '@/shared/format'
import { addDays, daysBetween, toDateKey, toIso } from '@/shared/local-date'
import { createTool, describeDay } from './tool'

const MOST_DAYS = 31
const PLANNED = 'rencana'

const day = z.iso.date()

export const dayTools = [
  createTool({
    name: 'schedule',
    description:
      'Reminders, important dates, planned meals and planned trips from one day to another, at most 31 days. Use it for what is on, what to eat and when something is.',
    input: z.object({ from: day, to: day }),
    run: async ({ from, to }, { now }) => {
      const last = daysBetween(from, to) > MOST_DAYS ? addDays(from, MOST_DAYS) : to
      const [reminders, meals, trips] = await Promise.all([
        fetchOccurrences(toIso(from), toIso(addDays(last, 1))),
        fetchMealPlans(from, last),
        fetchPlans(),
      ])
      return {
        reminders: reminders.map(({ title, category, occurs_at: time }) => ({
          day: describeDay(toDateKey(new Date(time)), now),
          time: formatTime(time),
          title,
          category,
        })),
        meals: meals.map((meal) => ({
          day: describeDay(meal.meal_date, now),
          meal: meal.meal_type,
          menu: meal.menu_description,
        })),
        trips: trips
          .filter(({ planned_date: date }) => date && date >= from && date <= last)
          .map(({ destination, planned_date: date, status }) => ({
            day: describeDay(date ?? from, now),
            destination,
            isDone: status !== PLANNED,
          })),
      }
    },
  }),
  createTool({
    name: 'shopping_list',
    description: 'What is on the shared shopping list now.',
    input: z.object({}),
    run: async () => {
      const items = (await fetchShoppingItems()).filter((item) => !item.cleared_at)
      if (items.length === 0) return 'The shopping list is empty.'
      return items.map(({ title, is_done: isDone }) => ({ title, isDone }))
    },
  }),
]
