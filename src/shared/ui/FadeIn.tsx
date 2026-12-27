import type React from 'react'
import { useEffect, useRef } from 'react'
import { Animated } from 'react-native'

export default function FadeIn({
  children,
  duration = 180,
  style,
}: {
  children: React.ReactNode
  duration?: number
  style?: object
}) {
  const opacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    opacity.setValue(0)
    Animated.timing(opacity, {
      toValue: 1,
      duration,
      useNativeDriver: true,
    }).start()
  }, [opacity, duration])

  return <Animated.View style={[{ flex: 1, opacity }, style]}>{children}</Animated.View>
}
