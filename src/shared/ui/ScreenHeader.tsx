import { Ionicons } from '@expo/vector-icons'
import { Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useThemeVars } from '../theme/useThemeVars'

type ScreenHeaderProps = {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  subtitle?: string
}

export default function ScreenHeader({ icon, title, subtitle }: ScreenHeaderProps) {
  const { primary } = useThemeVars()
  const insets = useSafeAreaInsets()

  return (
    <View className="mb-4 flex-row items-center gap-3" style={{ marginTop: insets.top }}>
      <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-soft">
        <Ionicons name={icon} size={20} color={primary} />
      </View>
      <View className="flex-1 shrink">
        <Text className="font-title text-xl font-bold text-ink">{title}</Text>
        {subtitle ? <Text className="text-xs text-muted">{subtitle}</Text> : null}
      </View>
    </View>
  )
}
