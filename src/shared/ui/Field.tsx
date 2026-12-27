import { type TextInputProps, View } from 'react-native'
import { Text, TextInput } from './Text'

type FieldProps = TextInputProps & { label: string; hint?: string }

export default function Field({ label, hint, className = '', ...rest }: FieldProps) {
  return (
    <View className={`mb-4 ${className}`}>
      <Text className="mb-1.5 font-medium text-muted">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        className="min-h-[52px] rounded-[14px] bg-raised px-4 py-3"
        {...rest}
      />
      {hint ? <Text className="mt-1.5 text-sm text-faint">{hint}</Text> : null}
    </View>
  )
}
