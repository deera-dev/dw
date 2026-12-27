import { addDays, toDateKey } from '@/shared/local-date'
import { fetchMealPlans, fetchRecipes } from '../api'
import { fetchShoppingItems } from './api'
import { composeList, type ListItem } from './list'
import { fetchItemPrices } from './prices-api'

export const DAYS_AHEAD = 2

export async function loadShoppingList(now = new Date()): Promise<ListItem[]> {
  const today = toDateKey(now)
  const [rows, meals, recipes, prices] = await Promise.all([
    fetchShoppingItems(),
    fetchMealPlans(today, addDays(today, DAYS_AHEAD)),
    fetchRecipes(),
    fetchItemPrices(),
  ])
  return composeList({ rows, meals, recipes, prices, now })
}
