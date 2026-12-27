export function formatNumber(value: number): string {
  const digits = String(Math.abs(Math.round(value)))
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return value <= -0.5 ? `-${grouped}` : grouped
}

export function formatRupiah(value: number): string {
  const amount = formatNumber(value)
  return amount.startsWith('-') ? `-Rp${amount.slice(1)}` : `Rp${amount}`
}

export function formatTime(iso: string): string {
  const date = new Date(iso)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}.${minutes}`
}
