import type { Coat } from './cat-look'

const INK = { dark: '#14161d', shine: '#ffffff', tongue: '#d98f8c' }
const WHITE = '#f3f2f1'

export const COATS = {
  joji: {
    ...INK,
    fur: '#747985',
    shade: '#575b66',
    marks: WHITE,
    muzzle: WHITE,
    chest: WHITE,
    legs: WHITE,
    feet: WHITE,
    inner: '#b98f8d',
    nose: '#d98c8a',
    eyes: '#dba23c',
    skull: 'M60 23c28 0 45 14 49 36c6 30-18 50-49 50s-55-20-49-50c4-22 21-36 49-36z',
    ear: 'M11 56C9 40 9 26 11 17c1-6 7-7 13-3l27 16z',
    hasHeavyLids: true,
    isStocky: true,
    collar: null,
  },
  jejen: {
    ...INK,
    fur: '#968f8b',
    shade: '#726b68',
    marks: '#7b7471',
    muzzle: '#a59e99',
    chest: '#a09994',
    legs: '#968f8b',
    feet: '#857e7a',
    inner: '#a98580',
    nose: '#45403f',
    eyes: '#ea8a24',
    skull: 'M60 24c25 0 42 13 45 35c4 28-16 48-45 48s-49-20-45-48c3-22 20-35 45-35z',
    ear: 'M15 54C13 34 13 18 17 8c2-6 8-6 13-1l22 23z',
    hasHeavyLids: false,
    isStocky: false,
    collar: null,
  },
} satisfies Record<string, Coat>

export type CatName = keyof typeof COATS
