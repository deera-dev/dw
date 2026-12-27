import { View } from 'react-native'
import { Text } from './Text'

export default function EmptyState({ text }: { text: string }) {
  return (
    <View className="py-8">
      <Text className="text-muted">{text}</Text>
    </View>
  )
}
