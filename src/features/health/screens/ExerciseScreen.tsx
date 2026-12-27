import { ScrollView, View } from 'react-native'
import ExerciseSection from '../components/ExerciseSection'

export default function ExerciseScreen() {
  return (
    <View className="flex-1 bg-surface">
      <ScrollView className="flex-1" contentContainerStyle={{ padding: 16 }}>
        <ExerciseSection />
      </ScrollView>
    </View>
  )
}
