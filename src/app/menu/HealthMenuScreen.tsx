import { useState } from 'react'
import { View } from 'react-native'
import ExerciseScreen from '../../features/health/screens/ExerciseScreen'
import HealthScreen from '../../features/health/screens/HealthScreen'
import PregnancyScreen from '../../features/pregnancy/screens/PregnancyScreen'
import { messages } from '../../shared/messages'
import FadeIn from '../../shared/ui/FadeIn'
import SegmentedTabs from '../../shared/ui/SegmentedTabs'

const SECTIONS = {
  body: { label: messages.health.body, Screen: HealthScreen },
  exercise: { label: messages.health.exercise, Screen: ExerciseScreen },
  pregnancy: { label: messages.health.pregnancy, Screen: PregnancyScreen },
}

type Section = keyof typeof SECTIONS

const OPTIONS = Object.entries(SECTIONS).map(([value, { label }]) => ({ value, label }))

export default function HealthMenuScreen() {
  const [section, setSection] = useState<Section>('body')
  const { Screen } = SECTIONS[section]

  return (
    <View className="flex-1 bg-surface">
      <SegmentedTabs
        value={section}
        onChange={(value) => setSection(value as Section)}
        options={OPTIONS}
      />
      <FadeIn key={section}>
        <Screen />
      </FadeIn>
    </View>
  )
}
