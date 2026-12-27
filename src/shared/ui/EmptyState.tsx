import { Ionicons } from '@expo/vector-icons'
import { Text, View } from 'react-native'

type EmptyStateProps = {
  icon: keyof typeof Ionicons.glyphMap
  text: string
}

export default function EmptyState({ icon, text }: EmptyStateProps) {
  return (
    <View className="items-center py-10">
      <Ionicons name={icon} size={32} color="#8A8D94" />
      <Text className="mt-2 text-center text-sm text-subtle">{text}</Text>
    </View>
  )
}
