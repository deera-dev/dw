export const now = new Date()
export const month = (back: number) => {
  const date = new Date(now.getFullYear(), now.getMonth() - back, 1, 12)
  return date.toISOString().slice(0, 10)
}
export const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000)
export const dateKey = (days: number) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(daysAgo(days))
