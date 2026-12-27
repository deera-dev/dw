import { Ionicons } from '@expo/vector-icons'
import { View } from 'react-native'
import { colors } from '../../../shared/theme/colors'
import Card from '../../../shared/ui/Card'
import { Text } from '../../../shared/ui/Text'

export default function MapScreen() {
  return (
    <View className="flex-1 bg-surface">
      <View className="px-4">
        <Card className="items-center py-8">
          <Ionicons name="phone-portrait-outline" size={32} color={colors.faint} />
          <Text className="mt-3 text-center text-sm text-ink">
            Fitur Peta Berdua cuma tersedia di aplikasi Android/iOS (development build),
            belum didukung di preview web.
          </Text>
        </Card>
      </View>
    </View>
  )
}
