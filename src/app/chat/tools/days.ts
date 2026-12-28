import { z } from 'zod'
import { fetchErrands } from '@/features/errands/api'
import { fetchFacts } from '@/features/facts/api'
import { fetchMealPlans } from '@/features/meals/api'
import { loadShoppingList } from '@/features/meals/shopping/load-list'
import { fetchOccurrences, fetchReminders } from '@/features/reminders/api'
import { comingOutings, describeOuting } from '@/features/reminders/outing'
import { fetchPlans } from '@/features/travel/api'
import { formatClock, formatTime } from '@/shared/format'
import { addDays, daysBetween, toDateKey, toIso } from '@/shared/local-date'
import { createTool, dayInput, describeDay } from './tool'

const MOST_DAYS = 31
const PLANNED = 'rencana'

export const dayTools = [
  createTool({
    name: 'schedule',
    description:
      'Reminders, important dates, planned meals and planned trips from one day to another, at most 31 days. Use it for what is on, what to eat and when something is.',
    input: z.object({ from: dayInput, to: dayInput }),
    run: async ({ from, to }, { now }) => {
      const last = daysBetween(from, to) > MOST_DAYS ? addDays(from, MOST_DAYS) : to
      const [reminders, meals, trips, series] = await Promise.all([
        fetchOccurrences(toIso(from), toIso(addDays(last, 1))),
        fetchMealPlans(from, last),
        fetchPlans(),
        fetchReminders(),
      ])
      return {
        reminders: reminders.map(
          ({ title, category, occurs_at: time, reminder_id: id }) => {
            const outing = comingOutings(
              [{ title, occurs_at: time, reminder_id: id }],
              series,
              now,
            )[0]
            return {
              day: describeDay(toDateKey(new Date(time)), now),
              time: formatTime(time),
              title,
              category,
              ...(outing && { preparation: describeOuting(outing) }),
            }
          },
        ),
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
    name: 'errands',
    description:
      'What each of them still has to do, for whom it is, by when, and who asked for it. Also what was finished in the last seven days.',
    input: z.object({}),
    run: async (_input, { now, people }) => {
      const nameOf = (id: string | null) =>
        people.find((person) => person.id === id)?.name ?? 'anyone'
      const errands = await fetchErrands()
      if (errands.length === 0) return 'There are no errands.'
      return errands.map((errand) => ({
        title: errand.title,
        forWhom: nameOf(errand.assigned_to),
        askedBy: nameOf(errand.created_by),
        day: errand.due_on ? describeDay(errand.due_on, now) : 'any day',
        time: errand.due_time ? formatClock(errand.due_time) : null,
        isDone: errand.done_at !== null,
      }))
    },
  }),
  createTool({
    name: 'household_facts',
    description:
      'Lasting things they asked DW to know: when documents run out, when something was last serviced or vaccinated and when it is next, sizes, and what each of them likes. Use it for a question about these, and for a gift, a meal or a purchase that depends on them.',
    input: z.object({}),
    run: async (_input, { now }) => {
      const facts = await fetchFacts()
      if (facts.length === 0) return 'Nothing lasting has been kept yet.'
      return facts.map(({ title, kind, detail, due_on: due, last_done_on: last }) => ({
        title,
        kind,
        detail,
        nextOrEnds: due && describeDay(due, now),
        lastDone: last && describeDay(last, now),
      }))
    },
  }),
  createTool({
    name: 'shopping_list',
    description: 'What is on the shared shopping list now.',
    input: z.object({}),
    run: async () => {
      const items = await loadShoppingList()
      if (items.length === 0) return 'The shopping list is empty.'
      return items.map(({ title, is_done: isDone }) => ({ title, isDone }))
    },
  }),
]
