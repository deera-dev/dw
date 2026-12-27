import { formatNumber } from '@/shared/format'

export function toAmountText(text: string): string {
  const digits = text.replace(/\D/g, '')
  const sign = text.trim().startsWith('-') ? '-' : ''
  return digits ? `${sign}${formatNumber(Number(digits))}` : sign
}

export function toAmount(text: string): number {
  return Number(text.replace(/\./g, '')) || 0
}
