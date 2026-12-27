import { Pressable, View } from 'react-native'
import { messages } from '../../../shared/messages'
import Field from '../../../shared/ui/Field'
import { Text } from '../../../shared/ui/Text'

type CategoryFieldProps = {
  value: string
  suggestions: string[]
  onChange: (category: string) => void
}

export default function CategoryField({
  value,
  suggestions,
  onChange,
}: CategoryFieldProps) {
  return (
    <View className="mb-4">
      <Field
        label={messages.money.category}
        className="mb-2"
        value={value}
        onChangeText={onChange}
      />
      <View className="flex-row flex-wrap gap-2">
        {suggestions.map((category) => {
          const selected = category === value
          return (
            <Pressable
              key={category}
              accessibilityRole="button"
              accessibilityLabel={category}
              accessibilityState={{ selected }}
              onPress={() => onChange(category)}
              className={`min-h-[44px] justify-center rounded-[14px] px-4 ${selected ? 'bg-action' : 'bg-raised'}`}
            >
              <Text className={selected ? 'font-bold text-on-action' : 'font-medium'}>
                {category}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
