const BULLET = /^\s*(?:[-•*]|\d+[.)])\s+/
const LONGEST = 80

export function splitIngredients(text: string): string[] {
  const lines = text.split('\n').filter((line) => line.trim())
  const parts = lines.length > 1 ? lines : text.split(/,(?!\d)/)
  return parts
    .map((part) => part.replace(BULLET, '').trim().slice(0, LONGEST))
    .filter(Boolean)
}
