import { z } from 'zod'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

const menuAutomation = z.object({
  status: z.enum(['on', 'off', 'needs_dishes']),
  needed: z.number(),
})

export type MenuAutomation = z.infer<typeof menuAutomation>

export async function fetchMenuAutomation(): Promise<MenuAutomation> {
  return menuAutomation.parse(await unwrap(supabase.rpc('menu_automation')))
}

export function swapMeal(id: string) {
  return unwrap(supabase.rpc('swap_meal', { p_id: id }))
}

export function setMenuFilling(isOn: boolean) {
  return unwrap(supabase.rpc('set_menu_filling', { p_is_on: isOn }))
}

export async function startWithDishes(names: string[], personId: string) {
  await unwrap(
    supabase
      .from('recipes')
      .insert(names.map((name) => ({ name, created_by: personId }))),
  )
  await setMenuFilling(true)
}
