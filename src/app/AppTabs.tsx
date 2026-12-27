import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import DashboardScreen from '../features/dashboard/screens/DashboardScreen'
import FinanceScreen from '../features/finance/screens/FinanceScreen'
import MealPlanScreen from '../features/meal-plan/screens/MealPlanScreen'
import ReminderCalendarScreen from '../features/reminders/screens/ReminderCalendarScreen'
import { messages } from '../shared/messages'
import { colors } from '../shared/theme/colors'
import MenuNavigator from './menu/MenuNavigator'

const Tab = createBottomTabNavigator()

export default function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarIcon: () => null,
        tabBarIconStyle: { display: 'none' },
        tabBarLabelPosition: 'below-icon',
        tabBarAllowFontScaling: false,
        tabBarLabelStyle: { fontFamily: 'SchibstedGrotesk_700Bold', fontSize: 14 },
        tabBarItemStyle: { justifyContent: 'center' },
      }}
    >
      <Tab.Screen name={messages.tabs.home} component={DashboardScreen} />
      <Tab.Screen name={messages.tabs.money} component={FinanceScreen} />
      <Tab.Screen name={messages.tabs.meals} component={MealPlanScreen} />
      <Tab.Screen name={messages.tabs.calendar} component={ReminderCalendarScreen} />
      <Tab.Screen name={messages.tabs.menu} component={MenuNavigator} />
    </Tab.Navigator>
  )
}
