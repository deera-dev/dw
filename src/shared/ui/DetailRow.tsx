import { Pressable, View } from 'react-native'
import { Text } from './Text'

type DetailRowProps = { label: string; value: string; onPress?: () => void }

export default function DetailRow({ label, value, onPress }: DetailRowProps) {
  const content = (
    <View className="min-h-[44px] flex-row items-center justify-between gap-4 py-2">
      <Text className="shrink-0 text-muted">{label}</Text>
      <Text className="shrink text-right font-bold">{value}</Text>
    </View>
  )
  if (!onPress) return content
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value}`}
      onPress={onPress}
      className="active:opacity-60"
    >
      {content}
    </Pressable>
  )
}
