import { unwrapAll } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { toDateKey } from '@/shared/local-date'

const TABLES = [
  'profiles',
  'accounts',
  'transactions',
  'reminders',
  'meal_plans',
  'recipes',
  'weight_logs',
  'water_logs',
  'exercise_logs',
  'blood_pressure_logs',
  'smoking_logs',
  'pregnancy_profile',
  'pregnancy_checklist_items',
  'pregnancy_emergency_contacts',
  'travel_plans',
  'travel_wishlist',
  'travel_checklist_items',
  'saved_places',
] as const

export async function collectData(): Promise<File> {
  const content: Record<string, unknown> = { exported_at: new Date().toISOString() }
  for (const table of TABLES) {
    content[table] = await unwrapAll<unknown>((from, to) =>
      supabase.from(table).select('*').order('id').range(from, to),
    )
  }
  return new File(
    [JSON.stringify(content, null, 2)],
    `dw-${toDateKey(new Date())}.json`,
    { type: 'application/json' },
  )
}

export async function handOver(file: File) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }
  const address = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = address
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(address), 60_000)
}
