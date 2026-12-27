import { useEffect, useState } from 'react'
import { Keyboard, type KeyboardAvoidingViewProps, Platform } from 'react-native'

// Sejak Expo SDK 53+, mode "edge-to-edge" di Android aktif secara default —
// dan itu bentrok dengan cara KeyboardAvoidingView menghitung tinggi keyboard
// kalau `behavior` selalu di-set (bisa bikin ada spasi hitam aneh & keyboard
// tetap nutupin input). Fix yang terbukti jalan: `behavior` HANYA aktif
// selagi keyboard betulan muncul, `undefined` waktu keyboard tersembunyi.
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
