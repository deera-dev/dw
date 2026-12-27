import { Pressable, View } from 'react-native'
import { Text } from './Text'

type Option = { value: string; label: string }

export default function SegmentedTabs({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (value: string) => void
  options: Option[]
}) {
  return (
    <View accessibilityRole="tablist" className="flex-row flex-wrap gap-x-6 px-5">
      {options.map((option) => {
        const active = option.value === value
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            className={`min-h-[44px] justify-center border-b-[3px] ${
              active ? 'border-ink' : 'border-surface'
            }`}
            onPress={() => onChange(option.value)}
          >
            <Text className={active ? 'font-bold text-ink' : 'font-medium text-faint'}>
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
