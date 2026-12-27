import type { Coat } from './cat-look'

const GREY = {
  fur: '#959aa6',
  shade: '#6f7480',
  inner: '#c3a09c',
  tongue: '#d98f8c',
  dark: '#14161d',
  shine: '#ffffff',
}

const WHITE = '#f1f1f3'

export const COATS = {
  joji: {
    ...GREY,
    muzzle: WHITE,
    blaze: WHITE,
    chest: WHITE,
    legs: WHITE,
    nose: '#c98a86',
    eyes: '#e2a03f',
  },
  jejen: {
    ...GREY,
    muzzle: '#abb0ba',
    blaze: null,
    chest: '#a2a7b2',
    legs: GREY.fur,
    nose: '#4f535e',
    eyes: '#eeb54c',
  },
} satisfies Record<string, Coat>

export type CatName = keyof typeof COATS
