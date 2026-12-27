import { expect, test } from 'vitest'
import { findCheaperSwaps, mealsStillAhead } from './cheaper-swaps'

const price = (title: string, amount: number) => ({
  title,
  unit: 'piece' as const,
  price: amount,
  total: amount,
  bought_on: '2026-12-08',
})

const recipe = (name: string, ingredients: string) => ({ id: name, name, ingredients })

const meal = (name: string, day = '10') => ({
  id: `${name} ${day}`,
  meal_date: `2026-12-${day}`,
  meal_type: 'malam',
  menu_description: name,
  recipe_id: name,
})

const item = (title: string, patch = {}) => ({
  id: title,
  title,
  is_done: false,
  cleared_at: null,
  ...patch,
})

const soup = recipe('Soto', 'Ayam\nKunyit\nGaram')
const tempeh = recipe('Tempe goreng', 'Tempe\nGaram')
const prices = [price('Ayam', 45_000), price('Tempe', 8_000)]

const kitchen = {
  meals: [meal('Soto')],
  recipes: [soup, tempeh],
  items: [item('Ayam'), item('Garam')],
  prices,
}

test('counts what leaves the list against what has to be bought instead', () => {
  const [swap] = findCheaperSwaps(kitchen)
  expect(swap).toMatchObject({ recipe: tempeh, saving: 37_000, added: ['Tempe'] })
  expect(swap?.removed.map(({ title }) => title)).toEqual(['Ayam'])
})

test('what is already in the basket or needed for another meal saves nothing', () => {
  const inBasket = [item('Ayam', { is_done: true }), item('Garam')]
  expect(findCheaperSwaps({ ...kitchen, items: inBasket })).toEqual([])
  const curry = recipe('Kari', 'Ayam')
  expect(
    findCheaperSwaps({
      ...kitchen,
      meals: [meal('Soto'), meal('Kari', '11')],
      recipes: [soup, tempeh, curry],
    }),
  ).toEqual([])
})

test('does not call a recipe cheaper when most of its prices are unknown', () => {
  expect(findCheaperSwaps({ ...kitchen, prices: [price('Ayam', 45_000)] })).toEqual([])
  const stirFry = recipe('Oseng', 'Tempe\nCabai\nKecap')
  const [swap] = findCheaperSwaps({
    ...kitchen,
    recipes: [soup, stirFry],
    prices: [...prices, price('Cabai', 5_000)],
  })
  expect(swap).toMatchObject({ saving: 32_000, unpriced: ['Kecap'] })
})

test('a recipe without ingredients and a tiny saving are left out', () => {
  const recipes = [soup, recipe('Telur', ''), tempeh]
  const almostSame = [price('Ayam', 10_000), price('Tempe', 8_000)]
  expect(findCheaperSwaps({ ...kitchen, recipes, prices: almostSame })).toEqual([])
})

test('offers one recipe for one meal only', () => {
  const steak = recipe('Steak', 'Daging')
  const swaps = findCheaperSwaps({
    meals: [meal('Soto'), meal('Steak', '11')],
    recipes: [soup, tempeh, steak],
    items: [item('Ayam'), item('Daging'), item('Garam')],
    prices: [...prices, price('Daging', 90_000)],
  })
  expect(swaps.map(({ meal: { recipe_id } }) => recipe_id)).toEqual(['Steak'])
})

test('a meal that has passed is no longer changed', () => {
  const lunch = { ...meal('Soto'), meal_type: 'siang' }
  const meals = [lunch, meal('Soto'), { ...lunch, meal_date: '2026-12-11' }]
  expect(mealsStillAhead(meals, '2026-12-10', 16)).toEqual(meals.slice(1))
  expect(mealsStillAhead(meals, '2026-12-10', 12)).toEqual(meals)
})
