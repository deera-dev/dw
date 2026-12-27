import type { Coat } from './cat-look'

const SKETCH: Coat = {
  fur: '#a3a6b2',
  shade: '#7d8191',
  light: '#e6e7ec',
  inner: '#c9a9a4',
  nose: '#b98780',
  eyes: '#f4f3f6',
  dark: '#14161d',
}

export const COATS = { joji: SKETCH, jejen: SKETCH }

export type CatName = keyof typeof COATS
