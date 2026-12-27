import type { Tables } from '@/lib/database.types'
import { addDays, toDateKey } from '@/shared/local-date'
import type { ShoppingItem } from './api'
import { splitIngredients } from './ingredients'
import type { ItemPrice } from './prices-api'
import { thingOf, wordsOf } from './thing'

type Meal = Pick<Tables<'meal_plans'>, 'meal_date' | 'meal_type' | 'recipe_id'>
type Recipe = Pick<Tables<'recipes'>, 'id' | 'ingredients'>
type Row = Pick<ShoppingItem, 'id' | 'title' | 'is_done' | 'cleared_at'>

export type ListItem = Row & { isFromMenu: boolean }

type Kitchen = {
  rows: Row[]
  meals: Meal[]
  recipes: Recipe[]
  prices: Pick<ItemPrice, 'title' | 'bought_on'>[]
  now: Date
}

const ENDS_AT: Record<string, number> = { sarapan: 11, siang: 15 }
const END_OF_DAY = 24
const FRESH_DAYS = 3
export const PANTRY_DAYS = 30
const PANTRY = new Set(
  `garam gula merica lada ketumbar jintan kecap minyak saus sambal terasi kaldu penyedap
   tepung cuka mentega margarin madu`.split(/\s+/),
)

export function mealsStillAhead<Planned extends Meal>(
  meals: Planned[],
  now: Date,
): Planned[] {
  const today = toDateKey(now)
  return meals.filter(({ meal_date: date, meal_type: type }) =>
    date === today ? now.getHours() < (ENDS_AT[type] ?? END_OF_DAY) : date > today,
  )
}

export function menuIngredients(meals: Meal[], recipes: Recipe[], now: Date): string[] {
  const planned = new Set(mealsStillAhead(meals, now).map(({ recipe_id: id }) => id))
  const things = new Map<string, string>()
  for (const { id, ingredients } of recipes) {
    if (!planned.has(id)) continue
    for (const title of splitIngredients(ingredients ?? '')) {
      if (!things.has(thingOf(title))) things.set(thingOf(title), capitalize(title))
    }
  }
  return [...things.values()]
}

const capitalize = (title: string) => title.charAt(0).toUpperCase() + title.slice(1)

function isStillAtHome(title: string, boughtOn: string, today: string): boolean {
  const days = wordsOf(title).some((word) => PANTRY.has(word)) ? PANTRY_DAYS : FRESH_DAYS
  return boughtOn >= addDays(today, -days)
}

export function composeList({ rows, meals, recipes, prices, now }: Kitchen): ListItem[] {
  const today = toDateKey(now)
  const open = rows.filter((row) => !row.cleared_at)
  const bought = [
    ...rows.flatMap(({ title, cleared_at: at }) =>
      at ? [{ title, on: toDateKey(new Date(at)) }] : [],
    ),
    ...prices.map(({ title, bought_on: on }) => ({ title, on })),
  ].filter(({ title, on }) => isStillAtHome(title, on, today))
  const known = new Set([...open, ...bought].map(({ title }) => thingOf(title)))
  return [
    ...open.map((row) => ({ ...row, isFromMenu: false })),
    ...menuIngredients(meals, recipes, now)
      .filter((title) => !known.has(thingOf(title)))
      .map((title) => ({
        id: `menu:${thingOf(title)}`,
        title,
        is_done: false,
        cleared_at: null,
        isFromMenu: true,
      })),
  ]
}
