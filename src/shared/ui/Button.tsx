import { ActivityIndicator, Pressable } from 'react-native'
import { colors } from '../theme/colors'
import { Text } from './Text'

type ButtonProps = {
  label: string
  onPress: () => void
  quiet?: boolean
  busy?: boolean
  disabled?: boolean
  className?: string
}

export default function Button({
  label,
  onPress,
  quiet = false,
  busy = false,
  disabled = false,
  className = '',
}: ButtonProps) {
  const inactive = busy || disabled
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      className={`min-h-[52px] items-center justify-center rounded-[14px] px-5 ${quiet ? '' : 'bg-action'} ${className}`}
      style={({ pressed }) => ({
        opacity: disabled ? 0.5 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      {busy ? (
        <ActivityIndicator color={quiet ? colors.ink : colors['on-action']} />
      ) : (
        <Text className={`font-bold ${quiet ? 'text-ink' : 'text-on-action'}`}>
          {label}
        </Text>
      )}
    </Pressable>
  )
}
