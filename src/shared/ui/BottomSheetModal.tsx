import type React from 'react'
import { useEffect } from 'react'
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native'

export default function BottomSheetModal({
  visible,
  onClose,
  children,
}: {
  visible: boolean
  onClose?: () => void
  children: React.ReactNode
}) {
  useEffect(() => {
    if (!visible || !onClose) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose()
      return true
    })
    return () => sub.remove()
  }, [visible, onClose])

  if (!visible) return null

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="box-none">
      <View
        style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(0,0,0,0.6)' }]}
      />
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }}
        >
          {children}
        </ScrollView>
      </View>
    </View>
  )
}
