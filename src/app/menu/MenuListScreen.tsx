import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Pressable, ScrollView } from 'react-native'
import { messages } from '../../shared/messages'
import ScreenTitle from '../../shared/ui/ScreenTitle'
import { Text } from '../../shared/ui/Text'
import type { MenuStackParams } from './MenuNavigator'

const ITEMS = ['health', 'travel', 'map', 'history', 'settings'] as const

export default function MenuListScreen({
  navigation,
}: NativeStackScreenProps<MenuStackParams, 'list'>) {
  return (
    <ScrollView className="flex-1 bg-surface">
      <ScreenTitle title={messages.tabs.menu} />
      {ITEMS.map((item) => (
        <Pressable
          key={item}
          accessibilityRole="button"
          onPress={() => navigation.navigate(item)}
          className="min-h-[60px] justify-center border-b border-line px-5 active:bg-raised"
        >
          <Text className="font-bold">{messages.menu[item]}</Text>
        </Pressable>
      ))}
    </ScrollView>
  )
}
