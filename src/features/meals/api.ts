import type { TablesInsert, TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

export function fetchMealPlans(from: string, to: string) {
  return unwrap(
    supabase.from('meal_plans').select('*').gte('meal_date', from).lte('meal_date', to),
  )
}

export function saveMealPlans(plans: TablesInsert<'meal_plans'>[]) {
  return unwrap(
    supabase.from('meal_plans').upsert(plans, { onConflict: 'meal_date,meal_type' }),
  )
}

export function deleteMealPlan(id: string) {
  return unwrap(supabase.from('meal_plans').delete().eq('id', id))
}

export function fetchTodayMeals() {
  return unwrap(supabase.from('v_today_meals').select('*'))
}

export function fetchRecipes() {
  return unwrap(
    supabase
      .from('recipes')
      .select('*')
      .order('is_favorite', { ascending: false })
      .order('name', { ascending: true }),
  )
}

export function insertRecipe(input: TablesInsert<'recipes'>) {
  return unwrap(supabase.from('recipes').insert(input))
}

export function updateRecipe(id: string, patch: TablesUpdate<'recipes'>) {
  return unwrap(supabase.from('recipes').update(patch).eq('id', id))
}

export function deleteRecipe(id: string) {
  return unwrap(supabase.from('recipes').delete().eq('id', id))
}
