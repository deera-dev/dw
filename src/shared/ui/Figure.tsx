import { View } from 'react-native'
import { Text } from './Text'

type FigureProps = { label: string; value: string | null }

export default function Figure({ label, value }: FigureProps) {
  return (
    <View accessible accessibilityLabel={value ? `${label} ${value}` : label}>
      <Text className="font-medium text-muted">{label}</Text>
      <Text adjustsFontSizeToFit numberOfLines={1} className="font-heavy text-figure">
        {value ?? ' '}
      </Text>
    </View>
  )
}
