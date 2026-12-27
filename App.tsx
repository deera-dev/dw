import './src/app/global.css'
import './src/shared/lib/mapbox'
import { QueryClientProvider } from '@tanstack/react-query'
import { useFonts } from 'expo-font'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { KeyboardAvoidingView, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { queryClient } from './src/app/queryClient'
import RootNavigator from './src/app/RootNavigator'
import { useAuthStore } from './src/shared/auth/authStore'
import { useKeyboardBehavior } from './src/shared/hooks/useKeyboardBehavior'
import { colors } from './src/shared/theme/colors'

export default function App() {
  const init = useAuthStore((s) => s.init)
  const keyboardBehavior = useKeyboardBehavior()
  const [fontsLoaded, fontError] = useFonts({
    SchibstedGrotesk_400Regular: require('./assets/fonts/SchibstedGrotesk_400Regular.ttf'),
    SchibstedGrotesk_500Medium: require('./assets/fonts/SchibstedGrotesk_500Medium.ttf'),
    SchibstedGrotesk_700Bold: require('./assets/fonts/SchibstedGrotesk_700Bold.ttf'),
    SchibstedGrotesk_800ExtraBold: require('./assets/fonts/SchibstedGrotesk_800ExtraBold.ttf'),
  })

  useEffect(() => {
    init()
  }, [init])

  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: colors.surface }} />
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" translucent={false} />
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={keyboardBehavior}>
          <RootNavigator />
        </KeyboardAvoidingView>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}
