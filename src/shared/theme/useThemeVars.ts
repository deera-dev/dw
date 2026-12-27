import { useAuthStore } from '../../features/auth/store/authStore'
import { darkPalette, getThemeKey, getThemeVars, themeColors } from './theme'

export function useThemeVars() {
  const session = useAuthStore((s) => s.session)
  const themeKey = getThemeKey(session?.user.email)
  const colors = themeColors[themeKey]

  return {
    themeKey,
    themeVars: getThemeVars(themeKey),
    primary: colors.primary,
    primaryDark: colors.primaryDark,
    primarySoft: colors.primarySoft,
    subtle: darkPalette.subtle,
    muted: darkPalette.muted,
    danger: darkPalette.danger,
    success: darkPalette.success,
  }
}
