import { expect, test } from 'vitest'
import { composeList, mealsToCook, menusWithoutIngredients } from './list'

const now = new Date('2026-12-10T16:00:00')

const meal = (recipe_id: string, meal_date = '2026-12-10', meal_type = 'malam') => ({
  meal_date,
  meal_type,
  recipe_id,
  menu_description: recipe_id,
  is_ordered: false,
})

const row = (title: string, cleared_at: string | null = null) => ({
  id: title,
  title,
  is_done: false,
  cleared_at,
})

const recipes = [
  { id: 'soup', name: 'Soto', ingredients: 'Ayam 1 ekor\nGaram' },
  { id: 'fried', name: 'Tempe goreng', ingredients: 'Tempe, garam 1 sdt' },
  { id: 'unplanned', name: 'Pecel udang', ingredients: 'Udang' },
]

const kitchen = {
  rows: [],
  meals: [meal('soup'), meal('fried', '2026-12-11')],
  recipes,
  prices: [],
  now,
}

const titles = (changes = {}) =>
  composeList({ ...kitchen, ...changes }).map(({ title }) => title)

test('takes what the planned recipes need, each thing once', () => {
  expect(titles()).toEqual(['Ayam 1 ekor', 'Garam', 'Tempe'])
})

test('a thing written with another amount is the same thing', () => {
  expect(titles({ rows: [row('ayam 2 kg')] })).toEqual(['ayam 2 kg', 'Garam', 'Tempe'])
})

test('what is still at home is left out, seasoning for longer', () => {
  const rows = [
    row('Garam', '2026-11-25T03:00:00Z'),
    row('Tempe', '2026-12-01T03:00:00Z'),
  ]
  const prices = [{ title: 'Ayam', bought_on: '2026-12-09' }]
  expect(titles({ rows, prices })).toEqual(['Tempe'])
})

test('a meal that has passed needs nothing any more', () => {
  const lunch = meal('soup', '2026-12-10', 'siang')
  const meals = [lunch, meal('fried'), { ...lunch, meal_date: '2026-12-11' }]
  expect(mealsToCook(meals, now)).toEqual(meals.slice(1))
  const ordered = { ...meal('fried'), is_ordered: true }
  expect(mealsToCook([ordered], now)).toEqual([])
})

test('a menu that was only typed uses the recipe with the same name', () => {
  const typed = { ...meal('soup'), recipe_id: null, menu_description: ' pecel Udang' }
  expect(titles({ meals: [typed] })).toEqual(['Udang'])
})

test('says which menus have no ingredients yet, each once', () => {
  const typed = (menu: string) => ({
    ...meal('soup'),
    recipe_id: null,
    menu_description: menu,
  })
  const empty = { id: 'empty', name: 'Sayur asem', ingredients: null }
  const meals = [meal('soup'), typed('Rawon'), typed('rawon'), typed('Sayur asem')]
  expect(menusWithoutIngredients(meals, [...recipes, empty], now)).toEqual([
    { menu: 'rawon', recipe: undefined },
    { menu: 'Sayur asem', recipe: empty },
  ])
})
