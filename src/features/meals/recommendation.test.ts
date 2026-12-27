import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Tables } from '@/lib/database.types'
import { recommendRecipeForMeal } from './recommendation'

type Recipe = Tables<'recipes'>

function recipe(id: string, isFavorite = false): Recipe {
  return { id, name: id, is_favorite: isFavorite } as Recipe
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-03-10T06:00:00+07:00') })
})

afterEach(() => {
  vi.useRealTimers()
})

test('suggests nothing without recipes', () => {
  expect(recommendRecipeForMeal([], [])).toBeNull()
})

test('prefers a favorite', () => {
  expect(recommendRecipeForMeal([recipe('soup'), recipe('curry', true)], [])?.id).toBe(
    'curry',
  )
})

test('prefers the recipe that was cooked longest ago', () => {
  const plans = [
    { recipe_id: 'soup', meal_date: '2026-03-09' },
    { recipe_id: 'curry', meal_date: '2026-03-04' },
  ]
  expect(recommendRecipeForMeal([recipe('soup'), recipe('curry')], plans)?.id).toBe(
    'curry',
  )
})
