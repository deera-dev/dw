const MULTIPLIERS: Record<string, number> = {
  rb: 1_000,
  ribu: 1_000,
  k: 1_000,
  jt: 1_000_000,
  juta: 1_000_000,
}

const SHORT = /^(\d{1,4}(?:[.,]\d{1,2})?)\s*(rb|ribu|k|jt|juta)$/
const FULL = /^(?:\d{1,3}(?:\.\d{3})+|\d{4,12})$/

export const AMOUNT_PATTERN = String.raw`(?:rp\.?\s*)?\d+(?:[.,]\d+)*(?:\s*(?:ribu|rb|k|juta|jt)(?![a-z]))?`

export function readAmount(text: string): number | null {
  const written = text
    .trim()
    .toLowerCase()
    .replace(/^rp\.?\s*/, '')
  if (FULL.test(written)) return Number(written.replaceAll('.', '')) || null
  const [, digits, unit] = SHORT.exec(written) ?? []
  if (!digits || !unit) return null
  return Math.round(Number(digits.replace(',', '.')) * (MULTIPLIERS[unit] ?? 0)) || null
}
