export function readDecimal(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'))
  return text.trim() !== '' && Number.isFinite(value) ? value : null
}

export function isBetween(value: number | null, lowest: number, highest: number) {
  return value !== null && value >= lowest && value <= highest
}
