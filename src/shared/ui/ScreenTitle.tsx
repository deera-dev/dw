import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from './Text'

export default function ScreenTitle({ title }: { title: string }) {
  const insets = useSafeAreaInsets()
  return (
    <View className="px-5 pb-2" style={{ paddingTop: insets.top + 20 }}>
      <Text accessibilityRole="header" className="font-heavy text-title">
        {title}
      </Text>
    </View>
  )
}
