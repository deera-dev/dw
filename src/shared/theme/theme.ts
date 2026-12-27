import { vars } from 'nativewind'
import { emailToUsername } from '../lib/auth'

export type ThemeKey = 'denny' | 'wulan' | 'default'

type ThemePalette = {
  primary: string
  primaryDark: string
  primarySoft: string
}

export const themeColors: Record<ThemeKey, ThemePalette> = {
  denny: {
    primary: '#3D72D6',
    primaryDark: '#9FC1FF',
    primarySoft: '#1B2C4D',
  },
  wulan: {
    primary: '#E0507D',
    primaryDark: '#FFA9C4',
    primarySoft: '#3D1D2C',
  },
  default: {
    primary: '#9AA0A8',
    primaryDark: '#E5E5E5',
    primarySoft: '#242424',
  },
}

const DARK_BASE = {
  ink: '#EDEDED',
  surface: '#0F1115',
  card: '#1B1E24',
  border: '#3C4048',
  subtle: '#8A8D94',
  muted: '#9AA0A8',
  danger: '#E5766D',
  success: '#6FCB74',
}

export function getThemeKey(email?: string | null): ThemeKey {
  const username = emailToUsername(email)
  if (username === 'denny') return 'denny'
  if (username === 'wulan') return 'wulan'
  return 'default'
}

export function getThemeVars(key: ThemeKey) {
  const c = themeColors[key]
  return vars({
    '--color-primary': c.primary,
    '--color-primary-dark': c.primaryDark,
    '--color-primary-soft': c.primarySoft,
  })
}

export const darkPalette = DARK_BASE

export const BRAND_ACCENT = '#4C7EF3'
