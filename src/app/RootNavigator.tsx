import { DarkTheme, NavigationContainer } from '@react-navigation/native'
import { ActivityIndicator, View } from 'react-native'
import LoginScreen from '../features/auth/screens/LoginScreen'
import { useAuthStore } from '../shared/auth/authStore'
import { useRealtimeSync } from '../shared/hooks/useRealtimeSync'
import { colors } from '../shared/theme/colors'
import AppTabs from './AppTabs'
import LocationSharing from './LocationSharing'

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.surface,
    card: colors.surface,
    border: colors.line,
    text: colors.ink,
  },
}

export default function RootNavigator() {
  const session = useAuthStore((s) => s.session)
  const loading = useAuthStore((s) => s.loading)

  useRealtimeSync(Boolean(session))

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color={colors.ink} />
      </View>
    )
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      {session ? (
        <>
          <LocationSharing />
          <AppTabs />
        </>
      ) : (
        <LoginScreen />
      )}
    </NavigationContainer>
  )
}
