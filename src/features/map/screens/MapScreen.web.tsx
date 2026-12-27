import { Ionicons } from '@expo/vector-icons'
import { Text, View } from 'react-native'
import Card from '../../../shared/ui/Card'
import ScreenHeader from '../../../shared/ui/ScreenHeader'

export default function MapScreen() {
  return (
    <View className="flex-1 bg-surface">
      <View className="px-4 pt-4">
        <ScreenHeader
          icon="map"
          title="Peta Berdua"
          subtitle="Lokasi realtime & tempat favorit"
        />
      </View>
      <View className="px-4">
        <Card className="items-center py-8">
          <Ionicons name="phone-portrait-outline" size={32} color="#8A8D94" />
          <Text className="mt-3 text-center text-sm text-ink">
            Fitur Peta Berdua cuma tersedia di aplikasi Android/iOS (development build),
            belum didukung di preview web.
          </Text>
        </Card>
      </View>
    </View>
  )
}
