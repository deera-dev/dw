const LONGEST_LABEL = 80

export function isDay(date: string): boolean {
  const time = Date.parse(`${date}T00:00:00Z`)
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === date
}

export function isBetween(date: string, first: string, last: string): boolean {
  return isDay(date) && date >= first && date <= last
}

export function isLabel(text: string): boolean {
  return text.trim() !== '' && text.length <= LONGEST_LABEL
}
