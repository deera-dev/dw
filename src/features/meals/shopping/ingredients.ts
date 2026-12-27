type Meal = { recipe_id: string | null }
type Recipe = { id: string; ingredients: string | null }

const BULLET = /^\s*(?:[-•*]|\d+[.)])\s+/
const LONGEST = 80

const keyOf = (title: string) => title.trim().toLowerCase()

export function splitIngredients(text: string): string[] {
  const lines = text.split('\n').filter((line) => line.trim())
  const parts = lines.length > 1 ? lines : text.split(/,(?!\d)/)
  return parts
    .map((part) => part.replace(BULLET, '').trim().slice(0, LONGEST))
    .filter(Boolean)
}

export function missingIngredients(
  meals: Meal[],
  recipes: Recipe[],
  listed: { title: string }[],
): string[] {
  const known = new Set(listed.map(({ title }) => keyOf(title)))
  const planned = new Set(meals.map(({ recipe_id: id }) => id))
  return recipes
    .filter(({ id }) => planned.has(id))
    .flatMap(({ ingredients }) => splitIngredients(ingredients ?? ''))
    .filter((title) => {
      if (known.has(keyOf(title))) return false
      known.add(keyOf(title))
      return true
    })
}
