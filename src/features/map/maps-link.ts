import type { Point } from './api'

const ANY_LINK = /^https?:\/\//i
const GOOGLE_MAPS = /^https:\/\/(www\.|maps\.)?google\.[a-z.]+\//i
const NUMBER = '(-?\\d+(?:\\.\\d+)?)'
const POINT_PATTERNS = [
  new RegExp(`!3d${NUMBER}!4d${NUMBER}`),
  new RegExp(`[?&](?:q|query|ll)=${NUMBER}(?:,|%2C)${NUMBER}`, 'i'),
  new RegExp(`@${NUMBER},${NUMBER}`),
]
const NAME = /\/maps\/place\/([^/@?]+)/

export type LinkedPlace = Point & { name: string }

export function isLink(text: string): boolean {
  return ANY_LINK.test(text.trim())
}

function readName(link: string): string {
  const encoded = NAME.exec(link)?.[1]?.replace(/\+/g, ' ')
  if (!encoded) return ''
  try {
    return decodeURIComponent(encoded)
  } catch {
    return encoded
  }
}

export function readMapsLink(text: string): LinkedPlace | null {
  const link = text.trim()
  if (!GOOGLE_MAPS.test(link)) return null
  for (const pattern of POINT_PATTERNS) {
    const match = pattern.exec(link)
    if (!match) continue
    const latitude = Number(match[1])
    const longitude = Number(match[2])
    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null
    return { latitude, longitude, name: readName(link) }
  }
  return null
}

export function mapsAddress({ latitude, longitude }: Point): string {
  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
}
