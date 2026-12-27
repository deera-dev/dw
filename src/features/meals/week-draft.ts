import type { Tables } from '@/lib/database.types'
import { addDays, daysBetween } from '@/shared/local-date'
import { MEAL_TYPES, type MealType } from './meal-types'

type Plan = Pick<
  Tables<'meal_plans'>,
  'meal_date' | 'meal_type' | 'menu_description' | 'recipe_id'
>
type Recipe = Pick<Tables<'recipes'>, 'id' | 'name' | 'is_favorite'>

type Dish = {
  name: string
  recipeId: string | null
  types: MealType[]
  score: number
}

export type DraftMeal = {
  date: string
  type: MealType
  name: string
  recipeId: string | null
}

export type MealHistory = { plans: Plan[]; recipes: Recipe[]; today: string }

const DAYS_DRAFTED = 7
const FEWEST_DISHES = 3
const FAVORITE_BONUS = 7
const LONGEST_REST = 30
const REGULAR_SHARE = 1 / 3
const COMMON_TYPES: MealType[] = ['siang', 'malam']

const keyOf = (name: string) => name.trim().toLowerCase()

function rankDishes({ plans, recipes, today }: MealHistory): Dish[] {
  const recipeNames = new Set(recipes.map(({ name }) => keyOf(name)))
  const typedNames = new Map(
    plans.map(({ menu_description: menu }) => [keyOf(menu), menu.trim()]),
  )
  const typedMenus = [...typedNames]
    .filter(([key]) => key && !recipeNames.has(key))
    .map(([, name]) => ({ id: null, name, is_favorite: false }))
  return [...recipes, ...typedMenus]
    .map(({ id, name, is_favorite: isFavorite }) => {
      const times = plans.filter((plan) => keyOf(plan.menu_description) === keyOf(name))
      const last = times
        .map(({ meal_date: date }) => date)
        .toSorted()
        .at(-1)
      const rest = last ? Math.max(daysBetween(last, today), 0) : LONGEST_REST
      const types = MEAL_TYPES.filter((type) =>
        times.some(({ meal_type }) => meal_type === type),
      )
      return {
        name,
        recipeId: id,
        types: types.length > 0 ? types : COMMON_TYPES,
        score: Math.min(rest, LONGEST_REST) + (isFavorite ? FAVORITE_BONUS : 0),
      }
    })
    .toSorted((a, b) => b.score - a.score || a.name.localeCompare(b.name))
}

function usualTypes(plans: Plan[]): MealType[] {
  const counts = MEAL_TYPES.map(
    (type) => plans.filter(({ meal_type }) => meal_type === type).length,
  )
  const most = Math.max(...counts)
  if (most === 0) return ['malam']
  return MEAL_TYPES.filter((_, index) => (counts[index] ?? 0) >= most * REGULAR_SHARE)
}

function emptySlots({ plans, today }: MealHistory) {
  const types = usualTypes(plans)
  return Array.from({ length: DAYS_DRAFTED }, (_, index) => addDays(today, index + 1))
    .flatMap((date) => types.map((type) => ({ date, type })))
    .filter(
      ({ date, type }) =>
        !plans.some((plan) => plan.meal_date === date && plan.meal_type === type),
    )
}

function planned({ plans, today }: MealHistory): string[] {
  return plans
    .filter(({ meal_date: date }) => date >= today)
    .map(({ menu_description: menu }) => keyOf(menu))
}

export function draftWeek(history: MealHistory): DraftMeal[] {
  const dishes = rankDishes(history)
  if (dishes.length < FEWEST_DISHES) return []
  const uses = new Map(planned(history).map((key) => [key, 1]))
  return emptySlots(history).flatMap((slot) => {
    const fitting = dishes.filter(({ types }) => types.includes(slot.type))
    const fewest = Math.min(...fitting.map(({ name }) => uses.get(keyOf(name)) ?? 0))
    const dish = fitting.find(({ name }) => (uses.get(keyOf(name)) ?? 0) === fewest)
    if (!dish) return []
    uses.set(keyOf(dish.name), fewest + 1)
    return [{ ...slot, name: dish.name, recipeId: dish.recipeId }]
  })
}

export function replaceDay(
  draft: DraftMeal[],
  date: string,
  history: MealHistory,
): DraftMeal[] {
  const dishes = rankDishes(history)
  const taken = new Set([...planned(history), ...draft.map(({ name }) => keyOf(name))])
  return draft.map((meal) => {
    if (meal.date !== date) return meal
    const fitting = dishes.filter(({ types }) => types.includes(meal.type))
    const index = fitting.findIndex(({ name }) => name === meal.name)
    const following = [...fitting.slice(index + 1), ...fitting.slice(0, index)]
    const dish = following.find(({ name }) => !taken.has(keyOf(name))) ?? following[0]
    if (!dish) return meal
    taken.add(keyOf(dish.name))
    return { ...meal, name: dish.name, recipeId: dish.recipeId }
  })
}
