import type { Tables } from '@/lib/database.types'
import { priceOf } from './estimate'
import { splitIngredients } from './ingredients'
import type { ItemPrice } from './prices-api'

type Meal = Pick<
  Tables<'meal_plans'>,
  'id' | 'meal_date' | 'meal_type' | 'menu_description' | 'recipe_id'
>
type Recipe = Pick<Tables<'recipes'>, 'id' | 'name' | 'ingredients'>
type ListItem = Pick<Tables<'shopping_items'>, 'id' | 'title' | 'is_done' | 'cleared_at'>

export type CheaperSwap = {
  meal: Meal
  recipe: Recipe
  saving: number
  removed: ListItem[]
  added: string[]
  unpriced: string[]
}

type Kitchen = {
  meals: Meal[]
  recipes: Recipe[]
  items: ListItem[]
  prices: ItemPrice[]
}

const SMALLEST_SAVING = 5_000
const UNPRICED_SHARE = 1 / 3
const SHOWN = 2

const keyOf = (title: string) => title.trim().toLowerCase()

const ingredientsOf = (recipe: Recipe | undefined) => [
  ...new Map(
    splitIngredients(recipe?.ingredients ?? '').map((title) => [keyOf(title), title]),
  ).values(),
]

const keysOf = (recipe: Recipe | undefined) => new Set(ingredientsOf(recipe).map(keyOf))

function costOf(titles: string[], prices: ItemPrice[]): number {
  return titles.reduce((sum, title) => sum + (priceOf(title, prices) ?? 0), 0)
}

function swapsFor(meal: Meal, { meals, recipes, items, prices }: Kitchen) {
  const recipeOf = ({ recipe_id: id }: Meal) => recipes.find((recipe) => recipe.id === id)
  const planned = new Set(meals.map(({ recipe_id: id }) => id))
  const known = new Set(items.map(({ title }) => keyOf(title)))
  const current = keysOf(recipeOf(meal))
  const neededElsewhere = new Set(
    meals
      .filter(({ id }) => id !== meal.id)
      .flatMap((other) => [...keysOf(recipeOf(other))]),
  )
  const onlyForThis = items.filter(
    ({ title, is_done, cleared_at }) =>
      !is_done &&
      !cleared_at &&
      current.has(keyOf(title)) &&
      !neededElsewhere.has(keyOf(title)),
  )

  return recipes
    .filter((recipe) => !planned.has(recipe.id) && ingredientsOf(recipe).length > 0)
    .map((recipe): CheaperSwap => {
      const wanted = keysOf(recipe)
      const removed = onlyForThis.filter(({ title }) => !wanted.has(keyOf(title)))
      const added = ingredientsOf(recipe).filter((title) => !known.has(keyOf(title)))
      const removedTitles = removed.map(({ title }) => title)
      return {
        meal,
        recipe,
        removed,
        added,
        unpriced: added.filter((title) => priceOf(title, prices) === null),
        saving: costOf(removedTitles, prices) - costOf(added, prices),
      }
    })
    .filter(
      ({ saving, unpriced, added }) =>
        saving >= SMALLEST_SAVING && unpriced.length <= added.length * UNPRICED_SHARE,
    )
    .toSorted((a, b) => b.saving - a.saving)
}

export function findCheaperSwaps(kitchen: Kitchen): CheaperSwap[] {
  const swaps = kitchen.meals
    .flatMap((meal) => swapsFor(meal, kitchen))
    .toSorted((a, b) => b.saving - a.saving)
  const chosen: CheaperSwap[] = []
  for (const swap of swaps) {
    const isTaken = chosen.some(
      ({ meal, recipe }) => meal.id === swap.meal.id || recipe.id === swap.recipe.id,
    )
    if (!isTaken) chosen.push(swap)
  }
  return chosen.slice(0, SHOWN)
}

const ENDS_AT: Record<string, number> = { sarapan: 11, siang: 15 }

export function mealsStillAhead<Planned extends Meal>(
  meals: Planned[],
  today: string,
  hour: number,
): Planned[] {
  return meals.filter(
    ({ meal_date, meal_type }) =>
      meal_date > today || (meal_date === today && hour < (ENDS_AT[meal_type] ?? 24)),
  )
}
