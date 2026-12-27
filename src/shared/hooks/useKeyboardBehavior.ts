import { useEffect, useState } from 'react'
import { Keyboard, type KeyboardAvoidingViewProps, Platform } from 'react-native'

const VISIBLE_BEHAVIOR: KeyboardAvoidingViewProps['behavior'] =
  Platform.OS === 'ios' ? 'padding' : 'height'

export function useKeyboardBehavior() {
  const [behavior, setBehavior] =
    useState<KeyboardAvoidingViewProps['behavior']>(undefined)

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () =>
      setBehavior(VISIBLE_BEHAVIOR),
    )
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setBehavior(undefined))
    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [])

  return behavior
}
