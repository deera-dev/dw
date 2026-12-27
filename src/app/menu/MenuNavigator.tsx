import { createNativeStackNavigator } from '@react-navigation/native-stack'
import ActivityLogScreen from '../../features/activity/screens/ActivityLogScreen'
import MapScreen from '../../features/map/screens/MapScreen'
import ProfileScreen from '../../features/profile/screens/ProfileScreen'
import TravelScreen from '../../features/travel/screens/TravelScreen'
import { messages } from '../../shared/messages'
import { colors } from '../../shared/theme/colors'
import HealthMenuScreen from './HealthMenuScreen'
import MenuListScreen from './MenuListScreen'

export type MenuStackParams = {
  list: undefined
  health: undefined
  travel: undefined
  map: undefined
  history: undefined
  settings: undefined
}

const Stack = createNativeStackNavigator<MenuStackParams>()

export default function MenuNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        contentStyle: { backgroundColor: colors.surface },
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.ink,
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        headerTitleStyle: { fontFamily: 'SchibstedGrotesk_800ExtraBold', fontSize: 20 },
      }}
    >
      <Stack.Screen
        name="list"
        component={MenuListScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="health"
        component={HealthMenuScreen}
        options={{ title: messages.menu.health }}
      />
      <Stack.Screen
        name="travel"
        component={TravelScreen}
        options={{ title: messages.menu.travel }}
      />
      <Stack.Screen
        name="map"
        component={MapScreen}
        options={{ title: messages.menu.map }}
      />
      <Stack.Screen
        name="history"
        component={ActivityLogScreen}
        options={{ title: messages.menu.history }}
      />
      <Stack.Screen
        name="settings"
        component={ProfileScreen}
        options={{ title: messages.menu.settings }}
      />
    </Stack.Navigator>
  )
}
