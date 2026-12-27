import { useEffect, useRef } from 'react'
import { Animated, Pressable, View } from 'react-native'
import { colors } from '../theme/colors'

export default function ToggleSwitch({
  value,
  onValueChange,
  disabled = false,
}: {
  value: boolean
  onValueChange: (v: boolean) => void
  disabled?: boolean
}) {
  const translateX = useRef(new Animated.Value(value ? 20 : 0)).current

  useEffect(() => {
    Animated.timing(translateX, {
      toValue: value ? 20 : 0,
      duration: 150,
      useNativeDriver: true,
    }).start()
  }, [value, translateX])

  return (
    <Pressable
      onPress={() => !disabled && onValueChange(!value)}
      disabled={disabled}
      style={{ opacity: disabled ? 0.5 : 1 }}
      className="h-6 w-11 justify-center rounded-full px-0.5"
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
    >
      <View
        className="h-6 w-11 justify-center rounded-full px-0.5"
        style={{
          backgroundColor: value ? colors.action : colors.line,
          position: 'absolute',
        }}
      />
      <Animated.View
        style={{
          height: 20,
          width: 20,
          borderRadius: 10,
          backgroundColor: value ? colors['on-action'] : colors.ink,
          transform: [{ translateX }],
          shadowColor: '#000',
          shadowOpacity: 0.15,
          shadowRadius: 2,
          shadowOffset: { width: 0, height: 1 },
          elevation: 1,
        }}
      />
    </Pressable>
  )
}
