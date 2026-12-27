const FIGURE = /(rp\.?\s*)?(\d+(?:[.,:]\d+)*)(?:\s*(rb|ribu|k|jt|juta)(?![\p{L}]))?/giu
const TIME = /^([01]?\d|2[0-3])[.:]([0-5]\d)$/
const DECIMAL = /^\d{1,3},\d{1,2}$/
const UNITS: Record<string, number> = {
  rb: 1_000,
  ribu: 1_000,
  k: 1_000,
  jt: 1_000_000,
  juta: 1_000_000,
}
const HIGHEST_SMALL = 31

type Figure = { value: number; hour: number | null; isMoney: boolean }

function toFigure([, currency, digits = '', unit]: RegExpMatchArray): Figure {
  const scale = unit ? UNITS[unit.toLowerCase()] : undefined
  if (scale) {
    const value = Math.round(Number(digits.replace(',', '.')) * scale)
    return { value, hour: null, isMoney: true }
  }
  const time = currency ? null : TIME.exec(digits)
  const value = DECIMAL.test(digits)
    ? Number(digits.replace(',', '.'))
    : Number(digits.replace(/\D/g, ''))
  return { value, hour: time ? Number(time[1]) : null, isMoney: Boolean(currency) }
}

function figuresIn(text: string): Figure[] {
  return [...text.matchAll(FIGURE)].map(toFigure)
}

export function hasUnknownFigure(said: string[], known: string[]): boolean {
  const values = new Set(known.flatMap(figuresIn).map(({ value }) => value))
  return said.flatMap(figuresIn).some(({ value, hour, isMoney }) => {
    if (values.has(value) || (hour !== null && values.has(hour))) return false
    return isMoney || value > HIGHEST_SMALL
  })
}
