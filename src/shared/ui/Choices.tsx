import { Pressable, View } from 'react-native'
import { Text } from './Text'

type ChoicesProps<Value extends string> = {
  label: string
  options: { value: Value; label: string }[]
  value: Value | null
  onChange: (value: Value) => void
}

export default function Choices<Value extends string>({
  label,
  options,
  value,
  onChange,
}: ChoicesProps<Value>) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 font-medium text-muted">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.value === value
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={option.label}
              onPress={() => onChange(option.value)}
              className={`min-h-[44px] justify-center rounded-[14px] px-4 ${
                selected ? 'bg-action' : 'bg-raised'
              }`}
            >
              <Text className={selected ? 'font-bold text-on-action' : 'font-medium'}>
                {option.label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
