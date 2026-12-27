import type React from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import BottomSheetModal from './BottomSheetModal'
import { Text } from './Text'

type SheetProps = {
  title: string
  visible: boolean
  onClose: () => void
  children: React.ReactNode
}

export default function Sheet({ title, visible, onClose, children }: SheetProps) {
  const insets = useSafeAreaInsets()
  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <View
        className="border-t border-line bg-surface px-5 pt-5"
        style={{ paddingBottom: insets.bottom + 20 }}
      >
        <Text accessibilityRole="header" className="mb-4 font-heavy text-xl">
          {title}
        </Text>
        {children}
      </View>
    </BottomSheetModal>
  )
}
