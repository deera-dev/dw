import type React from 'react'
import { useEffect, useRef } from 'react'
import { AccessibilityInfo, Animated } from 'react-native'

const DURATION_MS = 180

export default function FadeIn({
  children,
  style,
}: {
  children: React.ReactNode
  style?: object
}) {
  const opacity = useRef(new Animated.Value(1)).current

  useEffect(() => {
    let mounted = true
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!mounted || reduceMotion) return
      opacity.setValue(0.4)
      Animated.timing(opacity, {
        toValue: 1,
        duration: DURATION_MS,
        useNativeDriver: true,
      }).start()
    })
    return () => {
      mounted = false
    }
  }, [opacity])

  return <Animated.View style={[{ flex: 1, opacity }, style]}>{children}</Animated.View>
}
